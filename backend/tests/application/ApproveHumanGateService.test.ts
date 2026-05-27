import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { ApproveHumanGateUseCaseImpl } from '@/application/ApproveHumanGateUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { JobId } from '@/model/job/JobId.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import { FakePlanRunner } from './fakes/FakePlanRunner.js';
import { FakeImplementRunner } from './fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from './fakes/FakeReviewRunner.js';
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

describe('ApproveHumanGateUseCaseImpl', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobUseCaseImpl;
  let approveService: ApproveHumanGateUseCaseImpl;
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
    approveService = new ApproveHumanGateUseCaseImpl(jobs, dispatcher, runJobService);
    createJobService = new CreateJobUseCaseImpl(dispatcher, launcher);
  });

  it('approve from WaitingApproval → resumes pipeline → Done', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipeline(),
      config: withGate,
    });

    await runJobService.execute({ jobId: job.id }); // → WaitingApproval
    const result = await approveService.execute({ jobId: job.id });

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
    const result = await approveService.execute({ jobId: job.id });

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

    const result = await approveService.execute({ jobId: job.id });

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

    await runJobService.execute({ jobId: job.id }); // → Done

    const result = await approveService.execute({ jobId: job.id });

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
    await runJobService.execute({ jobId: job.id });
    publisher = new RejectingEventPublisher();
    approveService = new ApproveHumanGateUseCaseImpl(
      jobs,
      new JobEventDispatcher(jobs, publisher),
      runJobService,
    );

    await expect(approveService.execute({ jobId: job.id })).rejects.toThrow(
      'Publisher is unavailable',
    );

    const saved = await jobs.findById(job.id);
    expect(saved?.pullEvents().map((event) => event.constructor.name)).toContain('JobApproved');
  });

  it('approve from non-existent job returns err(not_found)', async () => {
    const nonExistentId = JobId.generate();
    const result = await approveService.execute({ jobId: nonExistentId });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('not_found');
    }
  });
});
