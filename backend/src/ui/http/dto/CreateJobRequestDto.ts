import { z } from 'zod';

export const createJobRequestSchema = z.object({
  task: z.string().min(1).max(2000),
  repository: z.string().min(1),
  options: z
    .object({
      humanGate: z.boolean().default(true),
      reviewer: z
        .object({ model: z.enum(['opus-4.7', 'sonnet-4.6', 'haiku-4.5']) })
        .nullable()
        .default(null),
    })
    .default({ humanGate: true, reviewer: null }),
});

export type CreateJobRequestDto = z.infer<typeof createJobRequestSchema>;
