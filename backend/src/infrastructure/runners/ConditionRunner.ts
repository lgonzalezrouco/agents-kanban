import type { Job } from '@/model/job/Job.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { PipelineExecutionContext } from '@/model/runner/PipelineExecutionContext.js';
import { parseConditionNodeConfig } from '@/model/pipeline/ConditionNodeConfig.js';
import { evaluateConditionExpression } from '@/infrastructure/runners/ConditionExpressionSandbox.js';
import { RunnerError } from '@/model/runner/RunnerError.js';

export class ConditionRunner implements NodeRunner {
  readonly nodeType = 'condition' as const;

  run(
    job: Job,
    node: PipelineNode,
    _signal?: AbortSignal,
    ctx?: PipelineExecutionContext,
  ): Promise<void> {
    const existing = job.conditionOutcome(node.id);
    if (existing !== undefined) {
      if (ctx) ctx.chosenTargetId = existing;
      return Promise.resolve();
    }
    const configResult = parseConditionNodeConfig(node);
    if (!configResult.ok) {
      return Promise.reject(new RunnerError(configResult.error.message, 'Unknown'));
    }
    if (!ctx) {
      return Promise.reject(
        new RunnerError('ConditionRunner requires execution context', 'Unknown'),
      );
    }
    const { expression, trueBranch, falseBranch } = configResult.value;
    const value = evaluateConditionExpression(expression, {
      job: { task: job.task, status: job.status.toString() },
      previousOutput: ctx.lastOutput,
    });
    const chosenTargetId = value ? trueBranch : falseBranch;
    job.recordConditionOutcome(node.id, chosenTargetId);
    ctx.chosenTargetId = chosenTargetId;
    return Promise.resolve();
  }
}
