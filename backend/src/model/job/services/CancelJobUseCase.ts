import type { JobId } from '@/model/job/JobId.js';
import type { Result } from '@/model/result/Result.js';

export interface CancelJobCommand {
  readonly jobId: JobId;
}

export interface CancelJobUseCase {
  execute(command: CancelJobCommand): Promise<Result<void, 'not_found' | 'terminal'>>;
}
