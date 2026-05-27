import type {
  StreamJobEventsUseCase,
  StreamJobEventsCommand,
  JobEventStream,
} from '@/model/job/services/StreamJobEventsUseCase.js';
import type { GetJobUseCase } from '@/model/job/services/GetJobUseCase.js';
import type { EventSubscriber } from '@/model/EventSubscriber.js';
import type { Result } from '@/model/result/Result.js';
import { err, ok } from '@/model/result/Result.js';

export class StreamJobEventsUseCaseImpl implements StreamJobEventsUseCase {
  constructor(
    private readonly subscriber: EventSubscriber,
    private readonly getJob: GetJobUseCase,
  ) {}

  async execute(command: StreamJobEventsCommand): Promise<Result<JobEventStream, 'not_found'>> {
    const job = await this.getJob.execute({ jobId: command.jobId });
    if (!job) return err('not_found');
    return ok(this.subscriber.subscribe(command.jobId, command.lastEventId));
  }
}
