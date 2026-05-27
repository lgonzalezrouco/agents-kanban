import { DomainEvent } from '@/model/shared/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { PullRequest } from '@/model/source/PullRequest.js';

export class PullRequestOpened extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly pullRequest: PullRequest,
  ) {
    super();
  }
}
