import { describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { RunJobUseCaseImpl } from '@/application/RunJobUseCaseImpl.js';
import { ApproveHumanGateUseCaseImpl } from '@/application/ApproveHumanGateUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { Branch } from '@/model/source/Branch.js';
import { Review } from '@/model/review/Review.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { FakeReviewRunner } from '@/infrastructure/runners/fakes/FakeReviewRunner.js';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { FakeJobLauncher } from './fakes/FakeJobLauncher.js';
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

    const createLauncher = new FakeJobLauncher();
    const runner = buildRunner(planRunner, implRunner, reviewRunner);
    const dispatcher = new JobEventDispatcher(jobs, publisher);
    const runJobService = new RunJobUseCaseImpl(jobs, runner, dispatcher);
    const createJobService = new CreateJobUseCaseImpl(dispatcher, createLauncher);
    const approveLauncher = new BackgroundJobLauncher(runJobService);
    const approveService = new ApproveHumanGateUseCaseImpl(jobs, dispatcher, approveLauncher);

    const config: JobConfig = { humanGateAfterPlan: true, reviewer: { model: 'opus-4.7' } };

    // Step 1: Create job with full pipeline (plan → humanGate → implement → review)
    const job = await createJobService.execute({
      task: 'implement full flow feature',
      repository: repo,
      pipeline: buildPipeline(true),
      config,
    });

    // Step 2: Run → WaitingApproval (plan produced, gate triggered)
    await runJobService.execute({ jobId: job.id });
    const afterRun = await jobs.findById(job.id);
    expect(afterRun?.status.equals(JobStatus.WaitingApproval)).toBe(true);

    // Step 3: Approve → fires background pipeline → Done (implement + review)
    await approveService.execute({ jobId: job.id });
    await approveLauncher.awaitAll();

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
