import type { NodeRunner } from '@/model/runner/NodeRunner.js';

export interface PlanRunner extends NodeRunner {
  readonly nodeType: 'plan';
}
