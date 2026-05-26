import { PipelineRunner } from '../../src/model/runner/PipelineRunner.js';
import { PlanRunner } from '../../src/model/runner/runners/PlanRunner.js';
import { HumanGateRunner } from '../../src/model/runner/runners/HumanGateRunner.js';
import { ImplementRunner } from '../../src/model/runner/runners/ImplementRunner.js';
import { ReviewRunner } from '../../src/model/runner/runners/ReviewRunner.js';
import type { FakePlanExecutor } from './fakes/FakePlanExecutor.js';
import type { FakeImplementExecutor } from './fakes/FakeImplementExecutor.js';
import type { FakeReviewExecutor } from './fakes/FakeReviewExecutor.js';
import type { NodeRunner } from '../../src/model/runner/NodeRunner.js';
import type { NodeType } from '../../src/model/pipeline/NodeType.js';

export function buildRunner(
  planExec: FakePlanExecutor,
  implExec: FakeImplementExecutor,
  reviewExec: FakeReviewExecutor,
): PipelineRunner {
  const runners = new Map<NodeType, NodeRunner>([
    ['plan', new PlanRunner(planExec)],
    ['humanGate', new HumanGateRunner()],
    ['implement', new ImplementRunner(implExec)],
    ['review', new ReviewRunner(reviewExec)],
  ]);
  return new PipelineRunner(runners);
}
