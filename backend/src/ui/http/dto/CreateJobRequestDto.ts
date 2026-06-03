import { z } from 'zod';
import { pipelineDtoSchema } from '@/ui/http/dto/PipelineDto.js';

export const createJobRequestSchema = z.object({
  task: z.string().min(1).max(2000),
  repository: z.string().min(1),
  pipeline: pipelineDtoSchema,
});

export type CreateJobRequestDto = z.infer<typeof createJobRequestSchema>;
