// backend/tests/integration/jobs.validation.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';
import { defaultPipelineDto, pipelineNoGateDto } from './pipelineBodies.js';
import type { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';

describe('Input validation', () => {
  let app: ReturnType<typeof buildTestApp>['app'];
  let launcher: BackgroundJobLauncher;

  beforeEach(() => {
    ({ app, launcher } = buildTestApp());
  });

  it('POST /jobs with empty task returns 400', async () => {
    const res = await request(app)
      .post('/jobs')
      .send({ task: '', repository: 'owner/repo', pipeline: defaultPipelineDto() });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
  });

  it('POST /jobs with malformed repository returns 400', async () => {
    const res = await request(app)
      .post('/jobs')
      .send({ task: 'my task', repository: 'not-a-valid-repo!!!', pipeline: defaultPipelineDto() });
    expect(res.status).toBe(400);
  });

  it('GET /jobs/:id with non-uuid id returns 400', async () => {
    const res = await request(app).get('/jobs/not-a-valid-id');
    expect(res.status).toBe(400);
  });

  it('POST /jobs/:id/approve on a Pending job returns 409', async () => {
    const createRes = await request(app).post('/jobs').send({
      task: 'test task',
      repository: 'owner/repo',
      pipeline: pipelineNoGateDto(),
    });
    expect(createRes.status).toBe(201);
    const { id } = createRes.body as { id: string };

    // Don't wait for launcher — approve immediately while Pending
    const approveRes = await request(app).post(`/jobs/${id}/approve`);
    expect(approveRes.status).toBe(409);

    await launcher.awaitAll();
  });

  it('POST /jobs/:id/cancel on unknown id returns 404', async () => {
    const res = await request(app).post('/jobs/00000000-0000-0000-0000-000000000000/cancel');
    expect(res.status).toBe(404);
  });
});
