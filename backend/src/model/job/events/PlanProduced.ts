import { DomainEvent } from '../../shared/DomainEvent.js';
import type { JobId } from '../JobId.js';
import type { Plan } from '../../plan/Plan.js';

export class PlanProduced extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly plan: Plan,
  ) {
    super();
  }
}
