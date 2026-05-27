import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { SseEventPublisher } from '@/infrastructure/events/SseEventPublisher.js';
import { JobCreated } from '@/model/job/events/JobCreated.js';
import { JobCompleted } from '@/model/job/events/JobCompleted.js';
import { JobFailed } from '@/model/job/events/JobFailed.js';
import { JobProgressed } from '@/model/job/events/JobProgressed.js';
import { JobId } from '@/model/job/JobId.js';

function makeId(): JobId {
  return JobId.generate();
}

describe('SseEventPublisher', () => {
  let publisher: SseEventPublisher;

  beforeEach(() => {
    publisher = new SseEventPublisher();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('assigns monotonic seq per job', async () => {
    const jobId = makeId();
    await publisher.dispatch(jobId, [new JobCreated(jobId), new JobCreated(jobId)]);
    const stream = publisher.subscribe(jobId);
    const results: number[] = [];
    for await (const e of stream) {
      results.push(e.seq);
      if (results.length === 2) break;
    }
    expect(results).toEqual([1, 2]);
  });

  it('separate jobs have separate seq counters', async () => {
    const a = makeId();
    const b = makeId();
    await publisher.dispatch(a, [new JobCreated(a)]);
    await publisher.dispatch(b, [new JobCreated(b)]);
    const aStream = publisher.subscribe(a);
    const bStream = publisher.subscribe(b);
    const aResult = await aStream[Symbol.asyncIterator]().next();
    const bResult = await bStream[Symbol.asyncIterator]().next();
    expect(aResult.value?.seq).toBe(1);
    expect(bResult.value?.seq).toBe(1);
  });

  it('subscribe with lastEventId replays only newer events', async () => {
    const jobId = makeId();
    await publisher.dispatch(jobId, [
      new JobCreated(jobId),
      new JobCreated(jobId),
      new JobCreated(jobId),
    ]);
    const stream = publisher.subscribe(jobId, 2);
    const iter = stream[Symbol.asyncIterator]();
    const result = await iter.next();
    expect(result.value?.seq).toBe(3);
  });

  it('subscribe with no lastEventId replays all buffered events', async () => {
    const jobId = makeId();
    await publisher.dispatch(jobId, [new JobCreated(jobId), new JobCreated(jobId)]);
    const stream = publisher.subscribe(jobId);
    const seqs: number[] = [];
    for await (const e of stream) {
      seqs.push(e.seq);
      if (seqs.length === 2) break;
    }
    expect(seqs).toEqual([1, 2]);
  });

  it('evicts buffer after EVICTION_DELAY_MS on terminal event', async () => {
    const jobId = makeId();
    await publisher.dispatch(jobId, [new JobCompleted(jobId)]);
    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    const stream = publisher.subscribe(jobId);
    const iter = stream[Symbol.asyncIterator]();
    // No buffered events — next() should hang (not resolve immediately)
    let resolved = false;
    const p = iter.next().then(() => {
      resolved = true;
    });
    await Promise.resolve(); // flush microtasks
    expect(resolved).toBe(false);
    await iter.return?.();
    await p.catch(() => undefined);
  });

  it('evicts buffer after EVICTION_DELAY_MS on JobFailed event', async () => {
    const jobId = makeId();
    await publisher.dispatch(jobId, [
      new JobFailed(jobId, { message: 'something went wrong', code: 'Unknown' }),
    ]);
    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    const stream = publisher.subscribe(jobId);
    const iter = stream[Symbol.asyncIterator]();
    // No buffered events — next() should hang (not resolve immediately)
    let resolved = false;
    const p = iter.next().then(() => {
      resolved = true;
    });
    await Promise.resolve(); // flush microtasks
    expect(resolved).toBe(false);
    await iter.return?.();
    await p.catch(() => undefined);
  });

  it('live events reach active subscribers', async () => {
    const jobId = makeId();
    const stream = publisher.subscribe(jobId);
    const iter = stream[Symbol.asyncIterator]();
    const nextP = iter.next();
    await publisher.dispatch(jobId, [new JobCreated(jobId)]);
    const result = await nextP;
    expect(result.done).toBe(false);
    expect(result.value?.event).toBeInstanceOf(JobCreated);
    await iter.return?.();
  });

  it('publishProgress streams JobProgressed events', async () => {
    const jobId = makeId();
    const stream = publisher.subscribe(jobId);
    const iter = stream[Symbol.asyncIterator]();
    const nextP = iter.next();
    await publisher.publishProgress(
      jobId,
      new JobProgressed(jobId, 'plan', 'assistant', 'hello', null),
    );
    const result = await nextP;
    expect(result.value?.event).toBeInstanceOf(JobProgressed);
    await iter.return?.();
  });
});
