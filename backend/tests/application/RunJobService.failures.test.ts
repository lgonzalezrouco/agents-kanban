import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import { Plan } from '../../src/model/plan/Plan.js';
import { PullRequest } from '../../src/model/source/PullRequest.js';
import { Branch } from '../../src/model/source/Branch.js';
import type { JobConfig } from '../../src/model/job/JobConfig.js';
import { FakePlanExecutor } from './fakes/FakePlanExecutor.js';
import { FakeImplementExecutor } from './fakes/FakeImplementExecutor.js';
import { FakeReviewExecutor } from './fakes/FakeReviewExecutor.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipelineNoGate } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

describe('RunJobService — failure branches', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planExec: FakePlanExecutor;
  let implExec: FakeImplementExecutor;
  let reviewExec: FakeReviewExecutor;
  let runJobService: RunJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planExec = new FakePlanExecutor();
    implExec = new FakeImplementExecutor();
    reviewExec = new FakeReviewExecutor();
    implExec.setResult(makePR());
    const runner = buildRunner(planExec, implExec, reviewExec);
    runJobService = new RunJobService(jobs, runner, publisher);
    createJobService = new CreateJobService(jobs, publisher);
  });

  it('plan executor throws → JobFailed with code PlanFailed, no PlanProduced event', async () => {
    planExec.setShouldThrow(true);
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
    planExec.setResult(makePlan());
    implExec.setShouldThrow(true);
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
