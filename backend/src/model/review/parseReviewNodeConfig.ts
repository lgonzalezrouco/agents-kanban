import { DomainError } from '@/model/error/DomainError.js';
import type { ReviewerConfig, ReviewerModel } from '@/model/job/ReviewerConfig.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { err, ok, type Result } from '@/model/result/Result.js';

const REVIEWER_MODELS = [
  'opus-4.7',
  'sonnet-4.6',
  'haiku-4.5',
] as const satisfies readonly ReviewerModel[];

function isReviewerModel(value: unknown): value is ReviewerModel {
  return typeof value === 'string' && (REVIEWER_MODELS as readonly string[]).includes(value);
}

export function parseReviewNodeConfig(node: PipelineNode): Result<ReviewerConfig, DomainError> {
  if (node.type !== 'review') {
    return err(new DomainError('Node is not a review node'));
  }
  const model = node.config?.['model'];
  if (!isReviewerModel(model)) {
    return err(new DomainError('Review node requires config.model'));
  }
  return ok({ model });
}
