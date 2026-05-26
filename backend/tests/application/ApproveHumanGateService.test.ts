import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { ApproveHumanGateService } from '../../src/application/ApproveHumanGateService.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { JobId } from '../../src/model/job/JobId.js';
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

describe('ApproveHumanGateService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let planExec: FakePlanExecutor;
  let implExec: FakeImplementExecutor;
  let reviewExec: FakeReviewExecutor;
  let runJobService: RunJobService;
  let approveService: ApproveHumanGateService;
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
    approveService = new ApproveHumanGateService(jobs, publisher, runJobService);
    createJobService = new CreateJobService(jobs, publisher);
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
    loaded!.start();
    await jobs.save(loaded!);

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

  it('approve from non-existent job returns err(not_found)', async () => {
    const nonExistentId = JobId.generate();
    const result = await approveService.execute(nonExistentId);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('not_found');
    }
  });
});
