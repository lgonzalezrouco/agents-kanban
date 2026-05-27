import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { CancelJobService } from '../../src/application/CancelJobService.js';
import { JobEventDispatcher } from '../../src/application/JobEventDispatcher.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { JobId } from '../../src/model/job/JobId.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import type { JobConfig } from '../../src/model/job/JobConfig.js';
import type { DomainEvent } from '../../src/model/shared/DomainEvent.js';
import { FakePlanRunner } from './fakes/FakePlanRunner.js';
import { FakeImplementRunner } from './fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from './fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipeline, buildPipelineNoGate, makePlan, makePR } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

class RejectingEventPublisher extends FakeEventPublisher {
  async dispatch(_events: DomainEvent[]): Promise<void> {
    throw new Error('Publisher is unavailable');
  }
}

describe('CancelJobService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobService;
  let cancelJobService: CancelJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobService(jobs, runner, dispatcher);
    cancelJobService = new CancelJobService(jobs, dispatcher);
    createJobService = new CreateJobService(dispatcher);
  });

  it('cancel from Pending → Failed with code Cancelled', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    const result = await cancelJobService.execute(job.id);

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Cancelled');
    expect(publisher.eventTypes).toContain('JobFailed');
  });

  it('cancel from WaitingApproval → Failed', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute(job.id); // runs to WaitingApproval
    const result = await cancelJobService.execute(job.id);

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Cancelled');
  });

  it('cancel from Done returns err(terminal)', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute(job.id); // runs to Done

    const result = await cancelJobService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('terminal');
    }
  });

  it('cancel from Failed returns err(terminal)', async () => {
    planRunner.setShouldThrow(true);
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute(job.id); // fails from plan throw

    const result = await cancelJobService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('terminal');
    }
  });

  it('after cancel, RunJobService.execute returns err(terminal)', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await cancelJobService.execute(job.id);
    const result = await runJobService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('terminal');
    }
  });

  it('retains JobFailed when dispatch fails during cancel', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });
    publisher = new RejectingEventPublisher();
    cancelJobService = new CancelJobService(jobs, new JobEventDispatcher(jobs, publisher));

    await expect(cancelJobService.execute(job.id)).rejects.toThrow('Publisher is unavailable');

    const saved = await jobs.findById(job.id);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).toContain('JobFailed');
  });

  it('cancel from Running status → Failed with Cancelled code', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    // Manually advance to Running
    const loaded = await jobs.findById(job.id);
    expect(loaded).not.toBeNull();
    if (loaded === null) throw new Error('test setup: job not found');
    loaded.start();
    await jobs.save(loaded);

    const result = await cancelJobService.execute(job.id);

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Cancelled');
  });

  it('cancel non-existent job returns err(not_found)', async () => {
    const nonExistentId = JobId.generate();
    const result = await cancelJobService.execute(nonExistentId);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('not_found');
    }
  });
});
