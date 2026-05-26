import type { Plan } from '../plan/Plan.js';
import type { RepositoryUrl } from '../source/RepositoryUrl.js';

export interface PlanExecutor {
  producePlan(task: string, repo: RepositoryUrl): Promise<Plan>;
}
