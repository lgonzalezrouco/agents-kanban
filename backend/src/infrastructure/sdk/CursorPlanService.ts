import type { Job } from '@/model/job/Job.js';
import type { Plan } from '@/model/plan/Plan.js';
import type { PlanService } from '@/model/plan/PlanService.js';
import type { CursorAgentSessionRegistry } from '@/infrastructure/sdk/CursorAgentSessionRegistry.js';

export class CursorPlanService implements PlanService {
  constructor(private readonly sessions: CursorAgentSessionRegistry) {}

  async producePlan(job: Job, signal?: AbortSignal): Promise<Plan> {
    const session = this.sessions.getOrCreate(job);
    try {
      return await session.producePlan(signal);
    } catch (cause: unknown) {
      await this.sessions.dispose(job.id);
      throw cause;
    }
  }
}
