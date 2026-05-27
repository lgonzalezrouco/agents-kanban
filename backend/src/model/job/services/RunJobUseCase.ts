import type { JobId } from '@/model/job/JobId.js';
import type { Result } from '@/model/result/Result.js';

export interface RunJobCommand {
  readonly jobId: JobId;
  readonly signal?: AbortSignal;
}

export interface RunJobUseCase {
  execute(command: RunJobCommand): Promise<Result<void, 'not_found' | 'terminal'>>;
}
