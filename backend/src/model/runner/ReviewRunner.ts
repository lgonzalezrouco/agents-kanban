import type { NodeRunner } from '@/model/runner/NodeRunner.js';

export interface ReviewRunner extends NodeRunner {
  readonly nodeType: 'review';
}
