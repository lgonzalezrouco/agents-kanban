import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '../../src/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobService } from '../../src/application/CreateJobService.js';
import { GetJobService } from '../../src/application/GetJobService.js';
import { ListJobsService } from '../../src/application/ListJobsService.js';
import { JobEventDispatcher } from '../../src/application/JobEventDispatcher.js';
import { JobStatus } from '../../src/model/job/JobStatus.js';
import { JobId } from '../../src/model/job/JobId.js';
import { RepositoryUrl } from '../../src/model/source/RepositoryUrl.js';
import type { DomainEvent } from '../../src/model/shared/DomainEvent.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { buildPipelineNoGate } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

class RejectingEventPublisher extends FakeEventPublisher {
  async dispatch(_events: DomainEvent[]): Promise<void> {
    throw new Error('Publisher is unavailable');
  }
}

describe('CreateJobService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let createJobService: CreateJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));
  });

  it('creates a job and saves it to the repository', async () => {
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    const saved = await jobs.findById(job.id);
    expect(saved).not.toBeNull();
    expect(saved?.id.equals(job.id)).toBe(true);
  });

  it('dispatches JobCreated event', async () => {
    await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    expect(publisher.eventTypes).toContain('JobCreated');
  });

  it('returns the created Job with Pending status', async () => {
    const job = await createJobService.execute({
      task: 'implement feature',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    expect(job.status.equals(JobStatus.Pending)).toBe(true);
    expect(job.task).toBe('implement feature');
    expect(job.repository.equals(repo)).toBe(true);
  });

  it('retains JobCreated when dispatch fails', async () => {
    publisher = new RejectingEventPublisher();
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));

    await expect(
      createJobService.execute({
        task: 'implement feature',
        repository: repo,
        pipeline: buildPipelineNoGate(),
      }),
    ).rejects.toThrow('Publisher is unavailable');

    const savedJobs = await jobs.findAll();
    const saved = savedJobs[0];
    if (!saved) throw new Error('test setup: job not saved');
    expect(saved.pullEvents().map((event) => event.constructor.name)).toContain('JobCreated');
  });
});

describe('GetJobService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let createJobService: CreateJobService;
  let getJobService: GetJobService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));
    getJobService = new GetJobService(jobs);
  });

  it('returns the job if found', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    const found = await getJobService.execute(job.id);

    expect(found).not.toBeNull();
    expect(found?.id.equals(job.id)).toBe(true);
  });

  it('returns null if not found', async () => {
    const nonExistentId = JobId.generate();
    const found = await getJobService.execute(nonExistentId);
    expect(found).toBeNull();
  });
});

describe('ListJobsService', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let createJobService: CreateJobService;
  let listJobsService: ListJobsService;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    createJobService = new CreateJobService(new JobEventDispatcher(jobs, publisher));
    listJobsService = new ListJobsService(jobs);
  });

  it('returns all jobs', async () => {
    await createJobService.execute({
      task: 'task 1',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });
    await createJobService.execute({
      task: 'task 2',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    const all = await listJobsService.execute();

    expect(all).toHaveLength(2);
  });

  it('returns empty array when no jobs', async () => {
    const all = await listJobsService.execute();
    expect(all).toHaveLength(0);
  });
});
