import { JobStatus } from '@/model/job/JobStatus.js';
import type { JobRepository } from '@/model/job/JobRepository.js';
import type { RunJobUseCase } from '@/model/job/services/RunJobUseCase.js';
import { err, ok } from '@/model/result/Result.js';
import type { Result } from '@/model/result/Result.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import type {
  ApproveHumanGateUseCase,
  ApproveHumanGateCommand,
} from '@/model/job/services/ApproveHumanGateUseCase.js';

export class ApproveHumanGateUseCaseImpl implements ApproveHumanGateUseCase {
  constructor(
    private readonly jobs: JobRepository,
    private readonly dispatcher: JobEventDispatcher,
    private readonly runJob: RunJobUseCase,
  ) {}

  async execute(
    command: ApproveHumanGateCommand,
  ): Promise<Result<void, 'not_found' | 'invalid_status'>> {
    const job = await this.jobs.findById(command.jobId);
    if (!job) return err('not_found');
    if (!job.status.equals(JobStatus.WaitingApproval)) return err('invalid_status');

    job.approve();
    await this.dispatcher.dispatch(job);

    const runResult = await this.runJob.execute({ jobId: command.jobId });
    if (runResult.ok === false && runResult.error === 'not_found') {
      return err('not_found');
    }
    // err('terminal') is acceptable — the pipeline may have failed the job
    // during run, which is a valid terminal state, not an approval error.
    return ok(undefined);
  }
}
