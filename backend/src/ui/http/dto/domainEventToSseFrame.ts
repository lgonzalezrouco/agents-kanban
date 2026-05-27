import type { BufferedEvent } from '@/model/EventSubscriber.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import { JobCreated } from '@/model/job/events/JobCreated.js';
import { PlanProduced } from '@/model/job/events/PlanProduced.js';
import { HumanApprovalRequested } from '@/model/job/events/HumanApprovalRequested.js';
import { JobApproved } from '@/model/job/events/JobApproved.js';
import { PullRequestOpened } from '@/model/job/events/PullRequestOpened.js';
import { ReviewCompleted } from '@/model/job/events/ReviewCompleted.js';
import { ReviewFailed } from '@/model/job/events/ReviewFailed.js';
import { JobCompleted } from '@/model/job/events/JobCompleted.js';
import { JobFailed } from '@/model/job/events/JobFailed.js';
import { JobProgressed } from '@/model/job/events/JobProgressed.js';

function serializeEventData(event: DomainEvent): unknown {
  if (event instanceof JobCreated) {
    return { jobId: event.jobId.toString() };
  }
  if (event instanceof PlanProduced) {
    return {
      jobId: event.jobId.toString(),
      plan: { markdown: event.plan.markdown, producedAt: event.plan.producedAt.toISOString() },
    };
  }
  if (event instanceof HumanApprovalRequested) {
    return { jobId: event.jobId.toString() };
  }
  if (event instanceof JobApproved) {
    return { jobId: event.jobId.toString() };
  }
  if (event instanceof PullRequestOpened) {
    return {
      jobId: event.jobId.toString(),
      pullRequest: {
        number: event.pullRequest.number,
        url: event.pullRequest.url,
        branch: event.pullRequest.branch.value,
      },
    };
  }
  if (event instanceof ReviewCompleted) {
    return {
      jobId: event.jobId.toString(),
      review: {
        markdown: event.review.markdown,
        model: event.review.model,
        completedAt: event.review.completedAt.toISOString(),
      },
    };
  }
  if (event instanceof ReviewFailed) {
    return {
      jobId: event.jobId.toString(),
      error: { message: event.error.message, code: event.error.code },
    };
  }
  if (event instanceof JobCompleted) {
    return { jobId: event.jobId.toString() };
  }
  if (event instanceof JobFailed) {
    return {
      jobId: event.jobId.toString(),
      error: { message: event.error.message, code: event.error.code },
    };
  }
  if (event instanceof JobProgressed) {
    return {
      jobId: event.jobId.toString(),
      phase: event.phase,
      kind: event.kind,
      text: event.text,
      ...(event.detail !== null ? { detail: event.detail } : {}),
    };
  }
  // Unknown event type: serialize base fields only
  return { eventId: event.eventId, occurredAt: event.occurredAt.toISOString() };
}

export function isTerminalEvent(event: DomainEvent): boolean {
  return event instanceof JobCompleted || event instanceof JobFailed;
}

export function domainEventToSseFrame(buffered: BufferedEvent): string {
  const eventName = buffered.event.constructor.name;
  const data = JSON.stringify(serializeEventData(buffered.event));
  return `id: ${buffered.seq}\nevent: ${eventName}\ndata: ${data}\n\n`;
}
