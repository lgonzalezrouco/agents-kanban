import { DomainError } from '@/model/error/DomainError.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { err, ok, type Result } from '@/model/result/Result.js';

export type ConditionNodeConfig = {
  readonly expression: string;
  readonly trueBranch: string;
  readonly falseBranch: string;
};

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseConditionNodeConfig(
  node: PipelineNode,
): Result<ConditionNodeConfig, DomainError> {
  if (node.type !== 'condition') {
    return err(new DomainError('Node is not a condition node'));
  }
  const expression = node.config?.['expression'];
  const trueBranch = node.config?.['trueBranch'];
  const falseBranch = node.config?.['falseBranch'];
  if (!nonEmptyString(expression)) {
    return err(new DomainError('Condition node requires config.expression'));
  }
  if (!nonEmptyString(trueBranch) || !nonEmptyString(falseBranch)) {
    return err(new DomainError('Condition node requires config.trueBranch and config.falseBranch'));
  }
  if (trueBranch === falseBranch) {
    return err(new DomainError('Condition trueBranch and falseBranch must differ'));
  }
  return ok({ expression, trueBranch, falseBranch });
}
