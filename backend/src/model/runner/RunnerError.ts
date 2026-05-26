import type { JobErrorCode } from '../job/JobError.js';

export class RunnerError extends Error {
  constructor(
    message: string,
    readonly jobErrorCode: JobErrorCode,
  ) {
    super(message);
    this.name = 'RunnerError';
  }
}
