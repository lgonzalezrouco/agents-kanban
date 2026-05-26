import type { NodeRunner } from './NodeRunner.js';

export interface PlanRunner extends NodeRunner {
  readonly nodeType: 'plan';
}
