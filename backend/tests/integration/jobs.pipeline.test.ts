import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './buildTestApp.js';
import type { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';

describe('Pipeline on POST /jobs', () => {
  let app: ReturnType<typeof buildTestApp>['app'];
  let launcher: BackgroundJobLauncher;

  beforeEach(() => {
    ({ app, launcher } = buildTestApp());
  });

  it('POST /jobs accepts valid condition pipeline', async () => {
    const res = await request(app)
      .post('/jobs')
      .send({
        task: 't',
        repository: 'owner/repo',
        pipeline: {
          nodes: [
            { id: 'plan', type: 'plan' },
            {
              id: 'cond',
              type: 'condition',
              config: {
                expression: 'true',
                trueBranch: 'implement',
                falseBranch: 'review',
              },
            },
            { id: 'implement', type: 'implement' },
            { id: 'review', type: 'review', config: { model: 'opus-4.7' } },
          ],
          edges: [
            ['plan', 'cond'],
            ['cond', 'implement'],
            ['cond', 'review'],
          ],
        },
      });
    expect(res.status).toBe(201);
    await launcher.awaitAll();
  });

  it('POST /jobs rejects tests node with 400', async () => {
    const res = await request(app)
      .post('/jobs')
      .send({
        task: 't',
        repository: 'owner/repo',
        pipeline: {
          nodes: [
            { id: 'plan', type: 'plan' },
            { id: 'tests', type: 'tests' },
            { id: 'implement', type: 'implement' },
          ],
          edges: [
            ['plan', 'tests'],
            ['tests', 'implement'],
          ],
        },
      });
    expect(res.status).toBe(400);
  });

  it('POST /jobs accepts review node with model', async () => {
    const res = await request(app)
      .post('/jobs')
      .send({
        task: 't',
        repository: 'owner/repo',
        pipeline: {
          nodes: [
            { id: 'plan', type: 'plan' },
            { id: 'implement', type: 'implement' },
            { id: 'review', type: 'review', config: { model: 'opus-4.7' } },
          ],
          edges: [
            ['plan', 'implement'],
            ['implement', 'review'],
          ],
        },
      });
    expect(res.status).toBe(201);
    expect(res.body.config).toBeUndefined();
    await launcher.awaitAll();
  });
});
