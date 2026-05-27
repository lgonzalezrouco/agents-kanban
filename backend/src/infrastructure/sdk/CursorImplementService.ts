import type { Job } from '@/model/job/Job.js';
import type { PullRequest } from '@/model/source/PullRequest.js';
import type { ImplementService } from '@/model/implement/ImplementService.js';
import type { CursorAgentSessionRegistry } from '@/infrastructure/sdk/CursorAgentSessionRegistry.js';

export class CursorImplementService implements ImplementService {
  constructor(private readonly sessions: CursorAgentSessionRegistry) {}

  async implementPlan(job: Job, signal?: AbortSignal): Promise<PullRequest> {
    const session = this.sessions.getOrCreate(job);
    try {
      return await session.implementPlan(signal);
    } finally {
      await this.sessions.dispose(job.id);
    }
  }
}
