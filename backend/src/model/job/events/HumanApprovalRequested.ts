import { DomainEvent } from '@/model/shared/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export class HumanApprovalRequested extends DomainEvent {
  constructor(readonly jobId: JobId) {
    super();
  }
}
