import { DomainEvent } from '@/model/entity/DomainEvent.js';
import type { JobId } from '@/model/job/JobId.js';

export type JobProgressPhase = 'plan' | 'implement';

export type JobProgressKind = 'assistant' | 'thinking' | 'status' | 'task' | 'tool_call';

export class JobProgressed extends DomainEvent {
  constructor(
    readonly jobId: JobId,
    readonly phase: JobProgressPhase,
    readonly kind: JobProgressKind,
    readonly text: string,
    readonly detail: Record<string, unknown> | null,
  ) {
    super();
  }
}
