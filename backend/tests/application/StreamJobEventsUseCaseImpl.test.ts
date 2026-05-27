import { describe, it, expect } from 'vitest';
import { StreamJobEventsUseCaseImpl } from '@/application/StreamJobEventsUseCaseImpl.js';
import { JobId } from '@/model/job/JobId.js';
import type { EventSubscriber } from '@/model/EventSubscriber.js';
import type { GetJobUseCase } from '@/model/job/services/GetJobUseCase.js';

function makeSubscriber(): EventSubscriber {
  return {
    subscribe: (_jobId, _lastEventId) => ({
      [Symbol.asyncIterator]: async function* () {
        yield* [];
      },
    }),
  };
}

function makeGetJob(returnsNull = false): GetJobUseCase {
  return {
    execute: async () => (returnsNull ? null : ({} as never)),
  };
}

describe('StreamJobEventsUseCaseImpl', () => {
  it('returns not_found when job does not exist', async () => {
    const useCase = new StreamJobEventsUseCaseImpl(makeSubscriber(), makeGetJob(true));
    const result = await useCase.execute({ jobId: JobId.generate() });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).toBe('not_found');
  });

  it('returns a stream when job exists', async () => {
    const useCase = new StreamJobEventsUseCaseImpl(makeSubscriber(), makeGetJob(false));
    const result = await useCase.execute({ jobId: JobId.generate() });
    expect(result.ok).toBe(true);
  });

  it('does not subscribe before checking job existence', async () => {
    let subscribed = false;
    const subscriber: EventSubscriber = {
      subscribe: () => {
        subscribed = true;
        return {
          [Symbol.asyncIterator]: async function* () {
            yield* [];
          },
        };
      },
    };
    const useCase = new StreamJobEventsUseCaseImpl(subscriber, makeGetJob(true));
    await useCase.execute({ jobId: JobId.generate() });
    expect(subscribed).toBe(false);
  });
});
