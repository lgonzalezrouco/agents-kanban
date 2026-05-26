import { describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { Job } from '../../../src/model/job/Job.js';
import { RepositoryUrl } from '../../../src/model/source/RepositoryUrl.js';
import { Pipeline } from '../../../src/model/pipeline/Pipeline.js';
import { PipelineNode } from '../../../src/model/pipeline/PipelineNode.js';
import { JobId } from '../../../src/model/job/JobId.js';

function makeJob(): Job {
  const pipeline = Pipeline.create([
    new PipelineNode('plan-1', 'plan'),
    new PipelineNode('impl-1', 'implement'),
  ]);
  return Job.create('Fix a bug', RepositoryUrl.from('owner', 'repo'), pipeline);
}

describe('InMemoryJobRepository', () => {
  it('save then findById round-trips', async () => {
    const repo = new InMemoryJobRepository();
    const job = makeJob();
    await repo.save(job);
    const found = await repo.findById(job.id);
    expect(found).toBe(job);
  });

  it('findById returns null for unknown id', async () => {
    const repo = new InMemoryJobRepository();
    const result = await repo.findById(JobId.generate());
    expect(result).toBeNull();
  });

  it('findAll returns all saved jobs', async () => {
    const repo = new InMemoryJobRepository();
    const a = makeJob();
    const b = makeJob();
    await repo.save(a);
    await repo.save(b);
    const all = await repo.findAll();
    expect(all).toHaveLength(2);
  });

  it('save overwrites on re-save', async () => {
    const repo = new InMemoryJobRepository();
    const job = makeJob();
    await repo.save(job);
    await repo.save(job);
    expect(await repo.findAll()).toHaveLength(1);
  });
});
