import { PipelineRunner } from '../../src/model/runner/PipelineRunner.js';
import { HumanGateRunner } from '../../src/infrastructure/runners/HumanGateRunner.js';
import type { PlanRunner } from '../../src/model/runner/PlanRunner.js';
import type { ImplementRunner } from '../../src/model/runner/ImplementRunner.js';
import type { ReviewRunner } from '../../src/model/runner/ReviewRunner.js';
import type { NodeRunner } from '../../src/model/runner/NodeRunner.js';
import type { NodeType } from '../../src/model/pipeline/NodeType.js';

export function buildRunner(
  planRunner: PlanRunner,
  implementRunner: ImplementRunner,
  reviewRunner: ReviewRunner,
): PipelineRunner {
  const runners = new Map<NodeType, NodeRunner>([
    ['plan', planRunner],
    ['humanGate', new HumanGateRunner()],
    ['implement', implementRunner],
    ['review', reviewRunner],
  ]);
  return new PipelineRunner(runners);
}
