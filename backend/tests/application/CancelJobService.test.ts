import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { CancelJobUseCaseImpl } from '@/application/CancelJobUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { JobId } from '@/model/job/JobId.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { FakeJobLauncher } from './fakes/FakeJobLauncher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipeline, buildPipelineNoGate, makePlan, makePR } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

class RejectingEventPublisher extends FakeEventPublisher {
  async dispatch(_jobId: JobId, _events: readonly DomainEvent[]): Promise<void> {
    throw new Error('Publisher is unavailable');
  }
}

describe('CancelJobUseCaseImpl', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobUseCaseImpl;
  let cancelJobService: CancelJobUseCaseImpl;
  let createJobService: CreateJobUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobUseCaseImpl(jobs, runner, dispatcher);
    cancelJobService = new CancelJobUseCaseImpl(jobs, dispatcher, launcher);
    createJobService = new CreateJobUseCaseImpl(dispatcher, launcher);
  });

  it('cancel from Pending → Failed with code Cancelled', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    const result = await cancelJobService.execute({ jobId: job.id });

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Cancelled');
    expect(publisher.eventTypes).toContain('JobFailed');
    expect(launcher.cancelled).toEqual([job.id.toString()]);
  });

  it('cancel from WaitingApproval → Failed', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute({ jobId: job.id }); // runs to WaitingApproval
    const result = await cancelJobService.execute({ jobId: job.id });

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

    await runJobService.execute({ jobId: job.id }); // runs to Done

    const result = await cancelJobService.execute({ jobId: job.id });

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

    await runJobService.execute({ jobId: job.id }); // fails from plan throw

    const result = await cancelJobService.execute({ jobId: job.id });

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

    await cancelJobService.execute({ jobId: job.id });
    const result = await runJobService.execute({ jobId: job.id });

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
    cancelJobService = new CancelJobUseCaseImpl(
      jobs,
      new JobEventDispatcher(jobs, publisher),
      launcher,
    );

    await expect(cancelJobService.execute({ jobId: job.id })).rejects.toThrow(
      'Publisher is unavailable',
    );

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

    const result = await cancelJobService.execute({ jobId: job.id });

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Cancelled');
  });

  it('cancel non-existent job returns err(not_found)', async () => {
    const nonExistentId = JobId.generate();
    const result = await cancelJobService.execute({ jobId: nonExistentId });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('not_found');
    }
  });
});
