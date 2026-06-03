import { PipelineRunner } from '@/model/runner/PipelineRunner.js';
import { HumanGateRunner } from '@/infrastructure/runners/HumanGateRunner.js';
import { ConditionRunner } from '@/infrastructure/runners/ConditionRunner.js';
import type { PlanRunner } from '@/model/runner/PlanRunner.js';
import type { ImplementRunner } from '@/model/runner/ImplementRunner.js';
import type { ReviewRunner } from '@/model/runner/ReviewRunner.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';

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
    ['condition', new ConditionRunner()],
  ]);
  return new PipelineRunner(runners);
}
