import { describe, expect, it } from 'vitest';
import { Job } from '../../../src/model/job/Job.js';
import { JobStatus } from '../../../src/model/job/JobStatus.js';
import { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';
import { Pipeline } from '../../../src/model/pipeline/Pipeline.js';
import { PipelineNode } from '../../../src/model/pipeline/PipelineNode.js';
import { Plan } from '../../../src/model/plan/Plan.js';
import { Review } from '../../../src/model/review/Review.js';
import { PullRequest } from '../../../src/model/source/PullRequest.js';
import { Branch } from '../../../src/model/source/Branch.js';
import { DomainError } from '../../../src/shared/errors.js';
import type { JobConfig } from '../../../src/model/job/JobConfig.js';
import { JobCreated } from '../../../src/model/job/events/JobCreated.js';
import { PlanProduced } from '../../../src/model/job/events/PlanProduced.js';
import { HumanApprovalRequested } from '../../../src/model/job/events/HumanApprovalRequested.js';
import { JobApproved } from '../../../src/model/job/events/JobApproved.js';
import { PullRequestOpened } from '../../../src/model/job/events/PullRequestOpened.js';
import { ReviewCompleted } from '../../../src/model/job/events/ReviewCompleted.js';
import { JobCompleted } from '../../../src/model/job/events/JobCompleted.js';
import { JobFailed } from '../../../src/model/job/events/JobFailed.js';
import { ReviewFailed } from '../../../src/model/job/events/ReviewFailed.js';

const repo = RepositoryUrl.from('owner', 'repo');

function makePipeline(): Pipeline {
  return Pipeline.create([
    new PipelineNode('plan-1', 'plan'),
    new PipelineNode('impl-1', 'implement'),
  ]);
}

function makePlan(): Plan {
  return new Plan('## Plan\n\nStep 1', new Date());
}

function makePR(): PullRequest {
  return PullRequest.from(1, 'https://github.com/owner/repo/pull/1', Branch.from('feature/x'));
}

function makeReview(): Review {
  return new Review('LGTM', 'opus-4.7', new Date());
}

const withGate: JobConfig = { humanGateAfterPlan: true, reviewer: null };
const withReviewer: JobConfig = { humanGateAfterPlan: false, reviewer: { model: 'opus-4.7' } };
const withGateAndReviewer: JobConfig = {
  humanGateAfterPlan: true,
  reviewer: { model: 'opus-4.7' },
};
const noGateNoReviewer: JobConfig = { humanGateAfterPlan: false, reviewer: null };

describe('Job', () => {
  describe('create()', () => {
    it('starts in Pending and emits JobCreated', () => {
      const job = Job.create('task', repo, makePipeline());
      expect(job.status.equals(JobStatus.Pending)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(JobCreated);
      expect((events[0] as JobCreated).jobId.equals(job.id)).toBe(true);
    });

    it('pullEvents() clears the queue', () => {
      const job = Job.create('task', repo, makePipeline());
      job.pullEvents();
      expect(job.pullEvents()).toHaveLength(0);
    });
  });

  describe('start()', () => {
    it('Pending → Running, no event', () => {
      const job = Job.create('task', repo, makePipeline());
      job.pullEvents();
      job.start();
      expect(job.status.equals(JobStatus.Running)).toBe(true);
      expect(job.pullEvents()).toHaveLength(0);
    });

    it('cannot start a Running job', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      expect(() => job.start()).toThrow(DomainError);
    });
  });

  describe('recordPlan()', () => {
    it('emits PlanProduced', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.pullEvents();
      const plan = makePlan();
      job.recordPlan(plan);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(PlanProduced);
      expect((events[0] as PlanProduced).plan).toBe(plan);
    });

    it('stores the plan', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      const plan = makePlan();
      job.recordPlan(plan);
      expect(job.plan).toBe(plan);
    });

    it('throws when not Running', () => {
      const job = Job.create('task', repo, makePipeline());
      expect(() => job.recordPlan(makePlan())).toThrow(DomainError);
    });
  });

  describe('requestApproval()', () => {
    it('Running → WaitingApproval, emits HumanApprovalRequested', () => {
      const job = Job.create('task', repo, makePipeline(), withGate);
      job.start();
      job.pullEvents();
      job.requestApproval();
      expect(job.status.equals(JobStatus.WaitingApproval)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(HumanApprovalRequested);
    });

    it('throws when humanGateAfterPlan is false', () => {
      const job = Job.create('task', repo, makePipeline(), noGateNoReviewer);
      job.start();
      expect(() => job.requestApproval()).toThrow(DomainError);
    });
  });

  describe('approve()', () => {
    it('WaitingApproval → Running, emits JobApproved', () => {
      const job = Job.create('task', repo, makePipeline(), withGate);
      job.start();
      job.requestApproval();
      job.pullEvents();
      job.approve();
      expect(job.status.equals(JobStatus.Running)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(JobApproved);
    });

    it('throws when not WaitingApproval', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      expect(() => job.approve()).toThrow(DomainError);
    });
  });

  describe('recordPullRequest()', () => {
    it('emits PullRequestOpened and stores PR', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.pullEvents();
      const pr = makePR();
      job.recordPullRequest(pr);
      expect(job.pullRequest).toBe(pr);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(PullRequestOpened);
    });

    it('throws when not Running', () => {
      const job = Job.create('task', repo, makePipeline(), withGate);
      job.start();
      job.requestApproval();
      expect(() => job.recordPullRequest(makePR())).toThrow(DomainError);
    });
  });

  describe('startReview()', () => {
    it('Running → Reviewing when reviewer configured', () => {
      const job = Job.create('task', repo, makePipeline(), withReviewer);
      job.start();
      job.startReview();
      expect(job.status.equals(JobStatus.Reviewing)).toBe(true);
    });

    it('throws when reviewer is null', () => {
      const job = Job.create('task', repo, makePipeline(), noGateNoReviewer);
      job.start();
      expect(() => job.startReview()).toThrow(DomainError);
    });
  });

  describe('recordReview()', () => {
    it('emits ReviewCompleted and stores review', () => {
      const job = Job.create('task', repo, makePipeline(), withReviewer);
      job.start();
      job.startReview();
      job.pullEvents();
      const review = makeReview();
      job.recordReview(review);
      expect(job.review).toBe(review);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(ReviewCompleted);
    });

    it('throws when not Reviewing', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      expect(() => job.recordReview(makeReview())).toThrow(DomainError);
    });
  });

  describe('recordReviewFailure()', () => {
    it('emits ReviewFailed but does NOT change status (non-fatal)', () => {
      const job = Job.create('task', repo, makePipeline(), withReviewer);
      job.start();
      job.startReview();
      job.pullEvents();
      job.recordReviewFailure({ message: 'timeout', code: 'ReviewerFailed' });
      expect(job.status.equals(JobStatus.Reviewing)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(ReviewFailed);
    });

    it('throws when not Reviewing', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      expect(() => job.recordReviewFailure({ message: 'x', code: 'ReviewerFailed' })).toThrow(
        DomainError,
      );
    });
  });

  describe('finish()', () => {
    it('Running → Done, emits JobCompleted', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.pullEvents();
      job.finish();
      expect(job.status.equals(JobStatus.Done)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(JobCompleted);
    });

    it('Reviewing → Done after review failure (non-fatal reviewer)', () => {
      const job = Job.create('task', repo, makePipeline(), withReviewer);
      job.start();
      job.startReview();
      job.recordReviewFailure({ message: 'x', code: 'ReviewerFailed' });
      job.pullEvents();
      job.finish();
      expect(job.status.equals(JobStatus.Done)).toBe(true);
    });

    it('throws from terminal states', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.finish();
      expect(() => job.finish()).toThrow(DomainError);
    });
  });

  describe('fail()', () => {
    it('transitions to Failed and emits JobFailed', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.pullEvents();
      job.fail({ message: 'something broke', code: 'ImplementFailed' });
      expect(job.status.equals(JobStatus.Failed)).toBe(true);
      const events = job.pullEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(JobFailed);
    });

    it('stores the error', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      const error = { message: 'oh no', code: 'Unknown' as const };
      job.fail(error);
      expect(job.error).toStrictEqual(error);
    });

    it('can fail from Pending', () => {
      const job = Job.create('task', repo, makePipeline());
      job.pullEvents();
      job.fail({ message: 'x', code: 'Unknown' });
      expect(job.status.equals(JobStatus.Failed)).toBe(true);
    });

    it('can fail from WaitingApproval', () => {
      const job = Job.create('task', repo, makePipeline(), withGate);
      job.start();
      job.requestApproval();
      job.fail({ message: 'x', code: 'Unknown' });
      expect(job.status.equals(JobStatus.Failed)).toBe(true);
    });

    it('throws from Done', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.finish();
      expect(() => job.fail({ message: 'x', code: 'Unknown' })).toThrow(DomainError);
    });
  });

  describe('cancel()', () => {
    it('transitions to Failed with Cancelled code', () => {
      const job = Job.create('task', repo, makePipeline());
      job.start();
      job.pullEvents();
      job.cancel();
      expect(job.status.equals(JobStatus.Failed)).toBe(true);
      expect(job.error?.code).toBe('Cancelled');
      const events = job.pullEvents();
      expect(events[0]).toBeInstanceOf(JobFailed);
    });
  });

  describe('full Plan → Gate → Implement → Review → Done flow', () => {
    it('emits events in order across the flow', () => {
      const job = Job.create('task', repo, makePipeline(), withGateAndReviewer);
      job.start();
      job.recordPlan(makePlan());
      job.requestApproval();
      job.approve();
      job.recordPullRequest(makePR());
      job.startReview();
      job.recordReview(makeReview());
      job.finish();

      const events = job.pullEvents();
      const types = events.map((e) => e.constructor.name);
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
});
