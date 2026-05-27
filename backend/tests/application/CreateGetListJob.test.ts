import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryJobRepository } from '@/infrastructure/persistence/InMemoryJobRepository.js';
import { CreateJobUseCaseImpl } from '@/application/CreateJobUseCaseImpl.js';
import { GetJobUseCaseImpl } from '@/application/GetJobUseCaseImpl.js';
import { ListJobsUseCaseImpl } from '@/application/ListJobsUseCaseImpl.js';
import { JobEventDispatcher } from '@/application/JobEventDispatcher.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { JobId } from '@/model/job/JobId.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { DomainEvent } from '@/model/entity/DomainEvent.js';
import { FakeEventPublisher } from './fakes/FakeEventPublisher.js';
import { FakeJobLauncher } from './fakes/FakeJobLauncher.js';
import { buildPipelineNoGate } from './helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

class RejectingEventPublisher extends FakeEventPublisher {
  async dispatch(_jobId: JobId, _events: readonly DomainEvent[]): Promise<void> {
    throw new Error('Publisher is unavailable');
  }
}

describe('CreateJobUseCaseImpl', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let createJobService: CreateJobUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);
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
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);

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

describe('GetJobUseCaseImpl', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let createJobService: CreateJobUseCaseImpl;
  let getJobService: GetJobUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);
    getJobService = new GetJobUseCaseImpl(jobs);
  });

  it('returns the job if found', async () => {
    const job = await createJobService.execute({
      task: 'task',
      repository: repo,
      pipeline: buildPipelineNoGate(),
    });

    const found = await getJobService.execute({ jobId: job.id });

    expect(found).not.toBeNull();
    expect(found?.id.equals(job.id)).toBe(true);
  });

  it('returns null if not found', async () => {
    const nonExistentId = JobId.generate();
    const found = await getJobService.execute({ jobId: nonExistentId });
    expect(found).toBeNull();
  });
});

describe('ListJobsUseCaseImpl', () => {
  let jobs: InMemoryJobRepository;
  let publisher: FakeEventPublisher;
  let launcher: FakeJobLauncher;
  let createJobService: CreateJobUseCaseImpl;
  let listJobsService: ListJobsUseCaseImpl;

  beforeEach(() => {
    jobs = new InMemoryJobRepository();
    publisher = new FakeEventPublisher();
    launcher = new FakeJobLauncher();
    createJobService = new CreateJobUseCaseImpl(new JobEventDispatcher(jobs, publisher), launcher);
    listJobsService = new ListJobsUseCaseImpl(jobs);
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
