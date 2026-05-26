import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { CancelJobService } from '../../src/application/CancelJobService.js';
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
import { buildPipeline, buildPipelineNoGate } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
const noGate: JobConfig = { humanGateAfterPlan: false, reviewer: null };

describe('CancelJobService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planExec: FakePlanExecutor;
  let implExec: FakeImplementExecutor;
  let reviewExec: FakeReviewExecutor;
  let runJobService: RunJobService;
  let cancelJobService: CancelJobService;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    planExec = new FakePlanExecutor();
    implExec = new FakeImplementExecutor();
    reviewExec = new FakeReviewExecutor();
    planExec.setResult(makePlan());
    implExec.setResult(makePR());
    const runner = buildRunner(planExec, implExec, reviewExec);
    runJobService = new RunJobService(jobs, runner, publisher);
    cancelJobService = new CancelJobService(jobs, publisher);
    createJobService = new CreateJobService(jobs, publisher);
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
    planExec.setShouldThrow(true);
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
});
