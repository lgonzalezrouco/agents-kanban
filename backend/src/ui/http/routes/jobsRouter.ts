import { Router } from 'express';
import { sharedSecretAuth } from '@/ui/http/middleware/sharedSecretAuth.js';
import { createJobRequestSchema } from '@/ui/http/dto/CreateJobRequestDto.js';
import { toJobResponseDto } from '@/ui/http/dto/JobResponseDto.js';
import { toJobSummaryDto } from '@/ui/http/dto/JobSummaryDto.js';
import { domainEventToSseFrame, isTerminalEvent } from '@/ui/http/dto/domainEventToSseFrame.js';
import { notFound, conflict } from '@/ui/http/dto/errors.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { JobId } from '@/model/job/JobId.js';
import { DomainError } from '@/model/error/DomainError.js';
import { buildPresetPipeline } from '@/model/pipeline/buildPresetPipeline.js';
import type { JobConfig } from '@/model/job/JobConfig.js';
import type { CreateJobUseCase } from '@/model/job/services/CreateJobUseCase.js';
import type { GetJobUseCase } from '@/model/job/services/GetJobUseCase.js';
import type { ListJobsUseCase } from '@/model/job/services/ListJobsUseCase.js';
import type { ApproveHumanGateUseCase } from '@/model/job/services/ApproveHumanGateUseCase.js';
import type { CancelJobUseCase } from '@/model/job/services/CancelJobUseCase.js';
import type { StreamJobEventsUseCase } from '@/model/job/services/StreamJobEventsUseCase.js';

export interface JobsRouterDeps {
  createJob: CreateJobUseCase;
  getJob: GetJobUseCase;
  listJobs: ListJobsUseCase;
  approveHumanGate: ApproveHumanGateUseCase;
  cancelJob: CancelJobUseCase;
  streamJobEvents: StreamJobEventsUseCase;
  secret: string;
}

function rawParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

function parseJobId(raw: string): JobId {
  const result = JobId.parse(raw);
  if (!result.ok) throw new DomainError(`Invalid job id: ${raw}`);
  return result.value;
}

export function createJobsRouter(deps: JobsRouterDeps): Router {
  const router = Router();
  const auth = sharedSecretAuth(deps.secret);

  router.post('/jobs', auth, async (req, res) => {
    const body = createJobRequestSchema.parse(req.body);
    const repoResult = RepositoryUrl.parse(body.repository);
    if (!repoResult.ok) throw repoResult.error;

    const pipeline = buildPresetPipeline(body.options);

    const config: JobConfig = {
      humanGateAfterPlan: body.options.humanGate,
      reviewer: body.options.reviewer,
    };

    const job = await deps.createJob.execute({
      task: body.task,
      repository: repoResult.value,
      pipeline,
      config,
    });

    res.status(201).json(toJobResponseDto(job));
  });

  router.get('/jobs', auth, async (_req, res) => {
    const jobs = await deps.listJobs.execute();
    res.json(jobs.map(toJobSummaryDto));
  });

  router.get('/jobs/:id', auth, async (req, res) => {
    const jobId = parseJobId(rawParam(req.params['id']));
    const job = await deps.getJob.execute({ jobId });
    if (!job) {
      res.status(404).json(notFound());
      return;
    }
    res.json(toJobResponseDto(job));
  });

  router.post('/jobs/:id/approve', auth, async (req, res) => {
    const jobId = parseJobId(rawParam(req.params['id']));
    const result = await deps.approveHumanGate.execute({ jobId });
    if (!result.ok) {
      if (result.error === 'not_found') {
        res.status(404).json(notFound());
        return;
      }
      res.status(409).json(conflict(result.error, `Cannot approve: ${result.error}`));
      return;
    }
    const job = await deps.getJob.execute({ jobId });
    if (!job) {
      res.status(404).json(notFound());
      return;
    }
    res.json(toJobResponseDto(job));
  });

  router.post('/jobs/:id/cancel', auth, async (req, res) => {
    const jobId = parseJobId(rawParam(req.params['id']));
    const result = await deps.cancelJob.execute({ jobId });
    if (!result.ok) {
      if (result.error === 'not_found') {
        res.status(404).json(notFound());
        return;
      }
      res.status(409).json(conflict(result.error, `Cannot cancel: ${result.error}`));
      return;
    }
    const job = await deps.getJob.execute({ jobId });
    if (!job) {
      res.status(404).json(notFound());
      return;
    }
    res.json(toJobResponseDto(job));
  });

  router.get('/jobs/:id/stream', auth, async (req, res) => {
    const jobId = parseJobId(rawParam(req.params['id']));
    const lastEventIdHeader = req.headers['last-event-id'];
    const lastEventId =
      typeof lastEventIdHeader === 'string'
        ? parseInt(lastEventIdHeader, 10) || undefined
        : undefined;

    const result = await deps.streamJobEvents.execute({
      jobId,
      ...(lastEventId !== undefined ? { lastEventId } : {}),
    });
    if (!result.ok) {
      res.status(404).json(notFound());
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();

    const heartbeat = setInterval(() => {
      res.write(': hb\n\n');
    }, 15_000).unref();

    const iterator = result.value[Symbol.asyncIterator]();
    let resolveClosed: (() => void) | null = null;
    const closed = new Promise<void>((resolve) => {
      resolveClosed = resolve;
    });
    let closedStream = false;

    const closeStream = (): void => {
      if (closedStream) return;
      closedStream = true;
      clearInterval(heartbeat);
      void iterator.return?.();
      resolveClosed?.();
    };

    req.on('close', closeStream);
    req.on('aborted', closeStream);
    res.on('close', closeStream);

    try {
      while (!res.writableEnded) {
        const buffered = await Promise.race([
          iterator.next(),
          closed.then(() => ({ done: true as const, value: undefined as never })),
        ]);
        if (buffered.done) break;
        res.write(domainEventToSseFrame(buffered.value));
        if (isTerminalEvent(buffered.value.event)) break;
      }
    } finally {
      req.off('close', closeStream);
      req.off('aborted', closeStream);
      res.off('close', closeStream);
      closeStream();
      if (!res.writableEnded) res.end();
    }
  });

  return router;
}
