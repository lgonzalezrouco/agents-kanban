import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { FakeJobLauncher } from './fakes/FakeJobLauncher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipelineNoGate, makePlan, makePR } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

describe('RunJobUseCaseImpl — failure branches', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobUseCaseImpl;
  let createJobService: CreateJobUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobUseCaseImpl(jobs, runner, dispatcher);
    createJobService = new CreateJobUseCaseImpl(dispatcher, launcher);
  });

  it('plan executor throws → JobFailed with code PlanFailed, no PlanProduced event', async () => {
    planRunner.setShouldThrow(true);
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('PlanFailed');
    expect(publisher.eventTypes).not.toContain('PlanProduced');
  });

  it('implement executor throws → JobFailed with code ImplementFailed, PlanProduced event still emitted', async () => {
    planRunner.setResult(makePlan());
    implRunner.setShouldThrow(true);
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute({ jobId: job.id });

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('ImplementFailed');
    expect(publisher.eventTypes).toContain('PlanProduced');
    expect(publisher.eventTypes).not.toContain('PullRequestOpened');
  });

  it('unexpected runner error → JobFailed with code Unknown', async () => {
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    const result = await runJobService.execute({ jobId: job.id });

    expect(result.ok).toBe(true);
    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('Unknown');
    expect(saved?.error?.message).toBe('FakePlanRunner: no plan set');
  });
});
