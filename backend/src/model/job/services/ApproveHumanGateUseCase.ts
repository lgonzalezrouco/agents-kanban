import type { JobId } from '@/model/job/JobId.js';
import type { Result } from '@/model/result/Result.js';

export interface ApproveHumanGateCommand {
  readonly jobId: JobId;
}

export interface ApproveHumanGateUseCase {
  execute(command: ApproveHumanGateCommand): Promise<Result<void, 'not_found' | 'invalid_status'>>;
}
