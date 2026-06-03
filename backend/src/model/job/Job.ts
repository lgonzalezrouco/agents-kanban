import { DomainError } from '@/model/error/DomainError.js';
import { AggregateRoot } from '@/model/entity/AggregateRoot.js';
import { JobId } from '@/model/job/JobId.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import type { JobError } from '@/model/job/JobError.js';
import type { Pipeline } from '@/model/pipeline/Pipeline.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { Plan } from '@/model/plan/Plan.js';
import type { PullRequest } from '@/model/source/PullRequest.js';
import type { Review } from '@/model/review/Review.js';
import { JobCreated } from '@/model/job/events/JobCreated.js';
import { PlanProduced } from '@/model/job/events/PlanProduced.js';
import { HumanApprovalRequested } from '@/model/job/events/HumanApprovalRequested.js';
import { JobApproved } from '@/model/job/events/JobApproved.js';
import { PullRequestOpened } from '@/model/job/events/PullRequestOpened.js';
import { ReviewCompleted } from '@/model/job/events/ReviewCompleted.js';
import { JobCompleted } from '@/model/job/events/JobCompleted.js';
import { JobFailed } from '@/model/job/events/JobFailed.js';
import { ReviewFailed } from '@/model/job/events/ReviewFailed.js';

export class Job extends AggregateRoot<JobId> {
  private _status: JobStatus;
  private _plan: Plan | null = null;
  private _pullRequest: PullRequest | null = null;
  private _review: Review | null = null;
  private _error: JobError | null = null;
  private _humanGateApproved = false;
  private readonly _conditionOutcomes = new Map<string, string>();

  private constructor(
    id: JobId,
    readonly task: string,
    readonly repository: RepositoryUrl,
    readonly pipeline: Pipeline,
    status: JobStatus,
  ) {
    super(id);
    this._status = status;
  }

  static create(task: string, repository: RepositoryUrl, pipeline: Pipeline): Job {
    const job = new Job(JobId.generate(), task, repository, pipeline, JobStatus.Pending);
    job.record(new JobCreated(job.id));
    return job;
  }

  get status(): JobStatus {
    return this._status;
  }

  get plan(): Plan | null {
    return this._plan;
  }

  get pullRequest(): PullRequest | null {
    return this._pullRequest;
  }

  get review(): Review | null {
    return this._review;
  }

  get error(): JobError | null {
    return this._error;
  }

  get humanGateApproved(): boolean {
    return this._humanGateApproved;
  }

  recordConditionOutcome(nodeId: string, targetNodeId: string): void {
    if (!this.pipeline.nodes.some((n) => n.id === nodeId)) {
      throw new DomainError(`Unknown condition node id: "${nodeId}"`);
    }
    if (!this.pipeline.nodes.some((n) => n.id === targetNodeId)) {
      throw new DomainError(`Unknown branch target node id: "${targetNodeId}"`);
    }
    this._conditionOutcomes.set(nodeId, targetNodeId);
  }

  conditionOutcome(nodeId: string): string | undefined {
    return this._conditionOutcomes.get(nodeId);
  }

  start(): void {
    this.transition(JobStatus.Running);
  }

  recordPlan(plan: Plan): void {
    if (!this._status.equals(JobStatus.Running)) {
      throw new DomainError(`recordPlan requires Running status; got ${this._status.toString()}`);
    }
    this._plan = plan;
    this.record(new PlanProduced(this.id, plan));
  }

  requestApproval(): void {
    if (!this.pipeline.hasNodeType('humanGate')) {
      throw new DomainError('Pipeline has no human gate node');
    }
    this.transition(JobStatus.WaitingApproval);
    this.record(new HumanApprovalRequested(this.id));
  }

  approve(): void {
    this.transition(JobStatus.Running);
    this._humanGateApproved = true;
    this.record(new JobApproved(this.id));
  }

  recordPullRequest(pr: PullRequest): void {
    if (!this._status.equals(JobStatus.Running)) {
      throw new DomainError(
        `recordPullRequest requires Running status; got ${this._status.toString()}`,
      );
    }
    this._pullRequest = pr;
    this.record(new PullRequestOpened(this.id, pr));
  }

  startReview(): void {
    if (!this.pipeline.hasNodeType('review')) {
      throw new DomainError('Pipeline has no review node');
    }
    this.transition(JobStatus.Reviewing);
  }

  recordReview(review: Review): void {
    if (!this._status.equals(JobStatus.Reviewing)) {
      throw new DomainError(
        `recordReview requires Reviewing status; got ${this._status.toString()}`,
      );
    }
    this._review = review;
    this.record(new ReviewCompleted(this.id, review));
  }

  // Reviewer failure is non-fatal: job stays in Reviewing, then finish() moves it to Done.
  recordReviewFailure(error: JobError): void {
    if (!this._status.equals(JobStatus.Reviewing)) {
      throw new DomainError(
        `recordReviewFailure requires Reviewing status; got ${this._status.toString()}`,
      );
    }
    this._error = error;
    this.record(new ReviewFailed(this.id, error));
  }

  finish(): void {
    this.transition(JobStatus.Done);
    this.record(new JobCompleted(this.id));
  }

  fail(error: JobError): void {
    this._error = error;
    this.transition(JobStatus.Failed);
    this.record(new JobFailed(this.id, error));
  }

  cancel(): void {
    this.fail({ message: 'Job was cancelled', code: 'Cancelled' });
  }

  private transition(next: JobStatus): void {
    if (!this._status.canTransitionTo(next)) {
      throw new DomainError(`Invalid transition: ${this._status.toString()} → ${next.toString()}`);
    }
    this._status = next;
  }
}
