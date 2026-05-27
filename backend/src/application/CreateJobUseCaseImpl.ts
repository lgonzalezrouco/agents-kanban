import { Job } from '@/model/job/Job.js';
import type { CreateJobUseCase, CreateJobCommand } from '@/model/job/services/CreateJobUseCase.js';
import type { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import type { JobLauncher } from '@/model/JobLauncher.js';

export class CreateJobUseCaseImpl implements CreateJobUseCase {
  constructor(
    private readonly dispatcher: JobEventDispatcher,
    private readonly launcher: JobLauncher,
  ) {}

  async execute(command: CreateJobCommand): Promise<Job> {
    const job = Job.create(command.task, command.repository, command.pipeline, command.config);
    await this.dispatcher.dispatch(job);
    this.launcher.launch(job.id);
    return job;
  }
}
