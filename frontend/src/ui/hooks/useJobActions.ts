import {
  approveJobService,
  cancelJobService,
  createJobService,
  getJobService,
  jobStreamRegistry,
  jobsStore,
} from '@/config/container.js';
import type { CreateJobRequestDto, JobResponseDto } from '@/model/job/JobDtos.js';
import type { JobId } from '@/model/job/JobId.js';

function actionErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Action failed';
}

export function useJobActions(): {
  createJob: (body: CreateJobRequestDto) => Promise<JobResponseDto>;
  approveJob: (id: JobId) => Promise<void>;
  cancelJob: (id: JobId) => Promise<JobResponseDto>;
} {
  const createJob = async (body: CreateJobRequestDto): Promise<JobResponseDto> => {
    const detail = await createJobService.execute(body);
    jobsStore.upsertFromDetail(detail);
    jobStreamRegistry.sync();
    return detail;
  };

  const approveJob = async (id: JobId): Promise<void> => {
    jobsStore.setActionError(id, null);
    try {
      await approveJobService.execute(id);
      const detail = await getJobService.execute(id);
      jobsStore.upsertFromDetail(detail);
      jobStreamRegistry.sync();
    } catch (err) {
      jobsStore.setActionError(id, actionErrorMessage(err));
      throw err;
    }
  };

  const cancelJob = async (id: JobId): Promise<JobResponseDto> => {
    jobsStore.setActionError(id, null);
    try {
      const detail = await cancelJobService.execute(id);
      jobsStore.upsertFromDetail(detail);
      jobStreamRegistry.sync();
      return detail;
    } catch (err) {
      jobsStore.setActionError(id, actionErrorMessage(err));
      throw err;
    }
  };

  return { createJob, approveJob, cancelJob };
}
