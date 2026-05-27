import { DomainEvent } from '@/model/shared/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';
import type { Plan } from '@/model/plan/Plan.js';

export class PlanProduced extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly plan: Plan,
  ) {
    super();
  }
}
