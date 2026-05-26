import type { Plan } from '../plan/Plan.js';
import type { PullRequest } from '../source/PullRequest.js';
import type { RepositoryUrl } from '../source/RepositoryUrl.js';

export interface ImplementExecutor {
  implementPlan(plan: Plan, repo: RepositoryUrl): Promise<PullRequest>;
}
