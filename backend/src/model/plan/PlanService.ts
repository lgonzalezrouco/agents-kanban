import type { Job } from '@/model/job/Job.js';
import type { Plan } from '@/model/plan/Plan.js';

export interface PlanService {
  producePlan(job: Job, signal?: AbortSignal): Promise<Plan>;
}
