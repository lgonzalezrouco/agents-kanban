import { PipelineRunner } from '../../src/model/runner/PipelineRunner.js';
import { PlanRunner } from '../../src/model/runner/runners/PlanRunner.js';
import { HumanGateRunner } from '../../src/model/runner/runners/HumanGateRunner.js';
import { ImplementRunner } from '../../src/model/runner/runners/ImplementRunner.js';
import { ReviewRunner } from '../../src/model/runner/runners/ReviewRunner.js';
import type { PlanExecutor } from '../../src/model/runner/PlanExecutor.js';
import type { ImplementExecutor } from '../../src/model/runner/ImplementExecutor.js';
import type { ReviewExecutor } from '../../src/model/runner/ReviewExecutor.js';
import type { NodeRunner } from '../../src/model/runner/NodeRunner.js';
import type { NodeType } from '../../src/model/pipeline/NodeType.js';

export function buildRunner(
  planExec: PlanExecutor,
  implExec: ImplementExecutor,
  reviewExec: ReviewExecutor,
): PipelineRunner {
  const runners = new Map<NodeType, NodeRunner>([
    ['plan', new PlanRunner(planExec)],
    ['humanGate', new HumanGateRunner()],
    ['implement', new ImplementRunner(implExec)],
    ['review', new ReviewRunner(reviewExec)],
  ]);
  return new PipelineRunner(runners);
}
