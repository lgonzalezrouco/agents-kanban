import { describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { RunJobService } from '../../src/application/RunJobService.js';
import { ApproveHumanGateService } from '../../src/application/ApproveHumanGateService.js';
import { JobEventDispatcher } from '../../src/application/JobEventDispatcher.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import { Plan } from '../../src/model/plan/Plan.js';
import { PullRequest } from '../../src/model/source/PullRequest.js';
import { Branch } from '../../src/model/source/Branch.js';
import { Review } from '../../src/model/review/Review.js';
import type { JobConfig } from '../../src/model/job/JobConfig.js';
import { FakePlanRunner } from './fakes/FakePlanRunner.js';
import { FakeImplementRunner } from './fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from './fakes/FakeReviewRunner.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildRunner } from './buildRunner.js';
import { buildPipeline } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

describe('full-flow smoke test', () => {
  it('full Plan → HumanGate → Implement → Review → Done flow', async () => {
    // Setup
    const jobs = new InMemoryJobRepository();
    const publisher = new FakeEventPublisher();
    const planRunner = new FakePlanRunner();
    const implRunner = new FakeImplementRunner();
    const reviewRunner = new FakeReviewRunner();

    planRunner.setResult(new Plan('## Plan\n\nStep 1', new Date()));
    implRunner.setResult(
      PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x')),
    );
    reviewRunner.setResult(new Review('LGTM', 'opus-4.7', new Date()));

    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    const runJobService = new RunJobService(jobs, runner, dispatcher);
    const createJobService = new CreateJobService(dispatcher);
    const approveService = new ApproveHumanGateService(jobs, dispatcher, runJobService);

    const config: JobConfig = { humanGateAfterPlan: true, reviewer: { model: 'opus-4.7' } };

    // Step 1: Create job with full pipeline (plan → humanGate → implement → review)
    const job = await createJobService.execute({
      task: 'implement full flow feature',
      repository: repo,
      pipeline: buildPipeline(true),
      config,
    });

    // Step 2: Run → WaitingApproval (plan produced, gate triggered)
    await runJobService.execute(job.id);
    const afterRun = await jobs.findById(job.id);
    expect(afterRun?.status.equals(JobStatus.WaitingApproval)).toBe(true);

    // Step 3: Approve → resumes → Done (implement + review)
    await approveService.execute(job.id);

    // Step 4: Assert final state
    const finalJob = await jobs.findById(job.id);
    expect(finalJob?.status.equals(JobStatus.Done)).toBe(true);
    expect(finalJob?.plan).not.toBeNull();
    expect(finalJob?.pullRequest).not.toBeNull();
    expect(finalJob?.review).not.toBeNull();

    // Step 5: Assert event sequence
    const types = publisher.eventTypes;
    expect(types).toEqual([
      'JobCreated',
      'PlanProduced',
      'HumanApprovalRequested',
      'JobApproved',
      'PullRequestOpened',
      'ReviewCompleted',
      'JobCompleted',
    ]);
  });
});
