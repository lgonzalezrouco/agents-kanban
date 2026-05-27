import type { Job } from '@/model/job/Job.js';
import type { JobId } from '@/model/job/JobId.js';
import type { Logger } from '@/infrastructure/logging/Logger.js';
import type { SseEventPublisher } from '@/infrastructure/events/SseEventPublisher.js';
import { GitHubRepositoryClient } from '@/infrastructure/github/GitHubRepositoryClient.js';
import { CursorAgentSession } from '@/infrastructure/sdk/CursorAgentSession.js';

type RegistryDeps = {
  readonly apiKey: string;
  readonly githubToken: string;
  readonly progress: SseEventPublisher;
  readonly logger?: Logger;
};

export class CursorAgentSessionRegistry {
  private readonly sessions = new Map<string, CursorAgentSession>();
  private readonly github: GitHubRepositoryClient;

  constructor(private readonly deps: RegistryDeps) {
    this.github = new GitHubRepositoryClient(deps.githubToken);
  }

  getOrCreate(job: Job): CursorAgentSession {
    const key = job.id.toString();
    const existing = this.sessions.get(key);
    if (existing) return existing;

    const session = new CursorAgentSession(job.id, job.task, job.repository, {
      apiKey: this.deps.apiKey,
      github: this.github,
      progress: this.deps.progress,
      ...(this.deps.logger !== undefined ? { logger: this.deps.logger } : {}),
    });
    this.sessions.set(key, session);
    return session;
  }

  cancel(jobId: JobId): void {
    this.sessions.get(jobId.toString())?.cancel();
  }

  async dispose(jobId: JobId): Promise<void> {
    const key = jobId.toString();
    const session = this.sessions.get(key);
    if (!session) return;
    await session.dispose();
    this.sessions.delete(key);
  }

  async disposeAll(): Promise<void> {
    const sessions = [...this.sessions.values()];
    this.sessions.clear();
    await Promise.all(sessions.map((session) => session.dispose()));
  }
}
