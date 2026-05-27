// backend/tests/integration/jobs.validation.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';
import type { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';

const SECRET = 'test-secret';

describe('Input validation', () => {
  let app: ReturnType<typeof buildTestApp>['app'];
  let launcher: BackgroundJobLauncher;

  beforeEach(() => {
    ({ app, launcher } = buildTestApp());
  });

  it('POST /jobs with empty task returns 400', async () => {
    const res = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({ task: '', repository: 'owner/repo' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
  });

  it('POST /jobs with malformed repository returns 400', async () => {
    const res = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({ task: 'my task', repository: 'not-a-valid-repo!!!' });
    expect(res.status).toBe(400);
  });

  it('GET /jobs/:id with non-uuid id returns 400', async () => {
    const res = await request(app).get('/jobs/not-a-valid-id').set('X-Api-Key', SECRET);
    expect(res.status).toBe(400);
  });

  it('POST /jobs/:id/approve on a Pending job returns 409', async () => {
    const createRes = await request(app)
      .post('/jobs')
      .set('X-Api-Key', SECRET)
      .send({
        task: 'test task',
        repository: 'owner/repo',
        options: { humanGate: false, reviewer: null },
      });
    expect(createRes.status).toBe(201);
    const { id } = createRes.body as { id: string };

    // Don't wait for launcher — approve immediately while Pending
    const approveRes = await request(app).post(`/jobs/${id}/approve`).set('X-Api-Key', SECRET);
    expect(approveRes.status).toBe(409);

    await launcher.awaitAll();
  });

  it('POST /jobs/:id/cancel on unknown id returns 404', async () => {
    const res = await request(app)
      .post('/jobs/00000000-0000-0000-0000-000000000000/cancel')
      .set('X-Api-Key', SECRET);
    expect(res.status).toBe(404);
  });
});
