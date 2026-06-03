import { z } from 'zod';
import { RUNNABLE_NODE_TYPES } from '@/model/pipeline/runnableNodeTypes.js';

const reviewerModelSchema = z.enum(['opus-4.7', 'sonnet-4.6', 'haiku-4.5']);

const planNodeSchema = z.object({ id: z.string().min(1), type: z.literal('plan') });
const implementNodeSchema = z.object({ id: z.string().min(1), type: z.literal('implement') });
const humanGateNodeSchema = z.object({ id: z.string().min(1), type: z.literal('humanGate') });
const reviewNodeSchema = z.object({
  id: z.string().min(1),
  type: z.literal('review'),
  config: z.object({ model: reviewerModelSchema }),
});

const conditionNodeSchema = z.object({
  id: z.string().min(1),
  type: z.literal('condition'),
  config: z.object({
    expression: z.string().min(1),
    trueBranch: z.string().min(1),
    falseBranch: z.string().min(1),
  }),
});

export const pipelineNodeDtoSchema = z.discriminatedUnion('type', [
  planNodeSchema,
  implementNodeSchema,
  humanGateNodeSchema,
  reviewNodeSchema,
  conditionNodeSchema,
]);

export const pipelineDtoSchema = z.object({
  nodes: z.array(pipelineNodeDtoSchema).min(1),
  edges: z.array(z.tuple([z.string().min(1), z.string().min(1)])),
});

export type PipelineDto = z.infer<typeof pipelineDtoSchema>;
export type PipelineNodeDto = z.infer<typeof pipelineNodeDtoSchema>;

export { RUNNABLE_NODE_TYPES };
