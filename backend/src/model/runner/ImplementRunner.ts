import type { NodeRunner } from './NodeRunner.js';

export interface ImplementRunner extends NodeRunner {
  readonly nodeType: 'implement';
}
