import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { ApproveHumanGateService } from '../../src/application/ApproveHumanGateService.js';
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

describe('ApproveHumanGateService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobService;
  let approveService: ApproveHumanGateService;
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
    approveService = new ApproveHumanGateService(jobs, dispatcher, runJobService);
    createJobService = new CreateJobService(dispatcher);
  });

  it('approve from WaitingApproval → resumes pipeline → Done', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute(job.id); // → WaitingApproval
    const result = await approveService.execute(job.id);

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Done)).toBe(true);
    expect(saved?.pullRequest).not.toBeNull();
  });

  it('approve from Pending returns err(invalid_status)', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    // Job is in Pending state (not yet run)
    const result = await approveService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('invalid_status');
    }
  });

  it('approve from Running returns err(invalid_status)', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    // Manually start the job to get it to Running
    const loaded = await jobs.findById(job.id);
    expect(loaded).not.toBeNull();
    if (loaded === null) throw new Error('test setup: job not found');
    loaded.start();
    await jobs.save(loaded);

    const result = await approveService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('invalid_status');
    }
  });

  it('approve from Done returns err(invalid_status)', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute(job.id); // → Done

    const result = await approveService.execute(job.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('invalid_status');
    }
  });

  it('retains JobApproved when dispatch fails during approval', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });
    await runJobService.execute(job.id);
    publisher = new RejectingEventPublisher();
    approveService = new ApproveHumanGateService(
      jobs,
      new JobEventDispatcher(jobs, publisher),
      runJobService,
    );

    await expect(approveService.execute(job.id)).rejects.toThrow('Publisher is unavailable');

    const saved = await jobs.findById(job.id);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).toContain('JobApproved');
  });

  it('approve from non-existent job returns err(not_found)', async () => {
    const nonExistentId = JobId.generate();
    const result = await approveService.execute(nonExistentId);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('not_found');
    }
  });
});
