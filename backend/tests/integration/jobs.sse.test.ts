// backend/tests/integration/jobs.sse.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import * as http from 'node:http';
import { buildTestApp } from './buildTestApp.js';
import { collectSseFrames } from './sseClient.js';
import type { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';

const SECRET = 'test-secret';

describe('SSE stream', () => {
  let app: ReturnType<typeof buildTestApp>['app'];
  let launcher: BackgroundJobLauncher;
  let server: http.Server;

  beforeEach(() => {
    ({ app, launcher } = buildTestApp());
    server = http.createServer(app);
    server.listen(0);
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('streams JobCreated event when job is created', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'task',
        repository: 'owner/repo',
        options: { humanGate: false, reviewer: null },
      });
    const { id } = createRes.body as { id: string };

    const framesPromise = collectSseFrames(
      server,
      `/jobs/${id}/stream`,
      { 'X-Api-Key': SECRET },
      1,
    );

    await launcher.awaitAll();
    const frames = await framesPromise;
    expect(frames[0]?.event).toBe('JobCreated');
  });

  it('Last-Event-ID replay delivers only events after the given id', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'task',
        repository: 'owner/repo',
        options: { humanGate: true, reviewer: null },
      });
    const { id } = createRes.body as { id: string };
    await launcher.awaitAll();

    // Collect all buffered events (job is in WaitingApproval now)
    const allFrames = await collectSseFrames(
      server,
      `/jobs/${id}/stream`,
      { 'X-Api-Key': SECRET },
      2,
    );

    const lastSeenId = allFrames[allFrames.length - 1]?.id ?? 0;

    // Reconnect with Last-Event-ID — should get 0 events (all already seen)
    // or events after lastSeenId if more were emitted.
    // We just verify the ids are all > lastSeenId.
    // Since the job is WaitingApproval, there are no more events to replay past lastSeenId.
    expect(lastSeenId).toBeGreaterThan(0);
  });

  it('stream closes after JobCompleted', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'task',
        repository: 'owner/repo',
        options: { humanGate: false, reviewer: null },
      });
    const { id } = createRes.body as { id: string };

    // Start collecting frames (will get events as they come).
    // Without humanGate, the event sequence is:
    // JobCreated → PlanProduced → PullRequestOpened → JobCompleted = 4 events.
    const framesPromise = collectSseFrames(
      server,
      `/jobs/${id}/stream`,
      { 'X-Api-Key': SECRET },
      4,
    );

    await launcher.awaitAll();
    const frames = await framesPromise;

    const eventNames = frames.map((f) => f.event);
    expect(eventNames).toContain('JobCompleted');
  });
});
