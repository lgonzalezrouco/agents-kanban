import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { JobEventDispatcher } from '../../src/application/JobEventDispatcher.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import type { JobConfig } from '../../src/model/job/JobConfig.js';
import { FakePlanRunner } from './fakes/FakePlanRunner.js';
import { FakeImplementRunner } from './fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from './fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipelineNoGate, makePlan, makePR } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

describe('RunJobService — failure branches', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planRunner: FakePlanRunner;
  let implRunner: FakeImplementRunner;
  let reviewRunner: FakeReviewRunner;
  let runJobService: RunJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planRunner = new FakePlanRunner();
    implRunner = new FakeImplementRunner();
    reviewRunner = new FakeReviewRunner();
    implRunner.setResult(makePR());
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    runJobService = new RunJobService(jobs, runner, dispatcher);
    createJobService = new CreateJobService(dispatcher);
  });

  it('plan executor throws → JobFailed with code PlanFailed, no PlanProduced event', async () => {
    planRunner.setShouldThrow(true);
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
      config: noGate,
    });

    await runJobService.execute(job.id);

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

    await runJobService.execute(job.id);

    const saved = await jobs.findById(job.id);
    expect(saved?.status.equals(JobStatus.Failed)).toBe(true);
    expect(saved?.error?.code).toBe('ImplementFailed');
    expect(publisher.eventTypes).toContain('PlanProduced');
    expect(publisher.eventTypes).not.toContain('PullRequestOpened');
  });
});
