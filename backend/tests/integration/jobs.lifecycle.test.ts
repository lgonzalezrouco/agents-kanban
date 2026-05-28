// backend/tests/integration/jobs.lifecycle.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';
import type { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';

const SECRET = 'test-secret';

describe('Job lifecycle', () => {
  let app: ReturnType<typeof buildTestApp>['app'];
  let launcher: BackgroundJobLauncher;

  beforeEach(() => {
    ({ app, launcher } = buildTestApp());
  });

  it('POST /jobs returns 201 with a job id', async () => {
    const res = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'add feature',
        repository: 'owner/repo',
        options: { humanGate: true, reviewer: null },
      });
    expect(res.status).toBe(201);
    // The background launcher fires immediately; status may already be Running.
    // We only assert that the response is well-formed.
    expect(res.body.id).toBeDefined();
    expect(typeof res.body.status).toBe('string');
    await launcher.awaitAll();
  });

  it('job reaches WaitingApproval after run with humanGate', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'my task',
        repository: 'owner/repo',
        options: { humanGate: true, reviewer: null },
      });
    const { id } = createRes.body as { id: string };

    await launcher.awaitAll();

    const getRes = await request(app).get(`/jobs/${id}`).set('X-Api-Key', SECRET);
    expect(getRes.status).toBe(200);
    expect(getRes.body.status).toBe('WaitingApproval');
    expect(getRes.body.plan).not.toBeNull();
  });

  it('approve resumes job and it reaches Done', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'my task',
        repository: 'owner/repo',
        options: { humanGate: true, reviewer: null },
      });
    const { id } = createRes.body as { id: string };
    await launcher.awaitAll();

    const approveRes = await request(app).post(`/jobs/${id}/approve`).set('X-Api-Key', SECRET);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.id).toBe(id);
    expect(typeof approveRes.body.status).toBe('string');
    await launcher.awaitAll();

    const getRes = await request(app).get(`/jobs/${id}`).set('X-Api-Key', SECRET);
    expect(getRes.body.status).toBe('Done');
    expect(getRes.body.pullRequest).not.toBeNull();
  });

  it('cancel sets status to Failed', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'my task',
        repository: 'owner/repo',
        options: { humanGate: true, reviewer: null },
      });
    const { id } = createRes.body as { id: string };
    await launcher.awaitAll();

    await request(app).post(`/jobs/${id}/cancel`).set('X-Api-Key', SECRET);

    const getRes = await request(app).get(`/jobs/${id}`).set('X-Api-Key', SECRET);
    expect(getRes.body.status).toBe('Failed');
  });

  it('GET /jobs returns all created jobs', async () => {
    await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({ task: 'job one', repository: 'owner/repo' });
    await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({ task: 'job two', repository: 'owner/repo' });
    await launcher.awaitAll();

    const listRes = await request(app).get('/jobs').set('X-Api-Key', SECRET);
    expect(listRes.body.length).toBe(2);
  });
});
