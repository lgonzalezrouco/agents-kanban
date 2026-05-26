import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';
import type { PullRequest } from '../../source/PullRequest.js';

export class PullRequestOpened extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly pullRequest: PullRequest,
  ) {
    super();
  }
}
