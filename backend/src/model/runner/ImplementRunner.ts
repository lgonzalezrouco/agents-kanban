import type { NodeRunner } from '@/model/runner/NodeRunner.js';

export interface ImplementRunner extends NodeRunner {
  readonly nodeType: 'implement';
}
