import type { NodeRunner } from './NodeRunner.js';

export interface ReviewRunner extends NodeRunner {
  readonly nodeType: 'review';
}
