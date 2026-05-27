import { describe, it, expect, vi } from 'vitest';
import { BackgroundJobLauncher } from '@/infrastructure/runtime/BackgroundJobLauncher.js';
import { JobId } from '@/model/job/JobId.js';
import { ok } from '@/model/result/Result.js';
import type { RunJobUseCase } from '@/model/job/services/RunJobUseCase.js';

function makeRunUseCase(delay = 0): RunJobUseCase {
  return {
    execute: vi.fn(async () => {
      if (delay > 0) await new Promise((r) => setTimeout(r, delay));
      return ok(undefined);
    }),
  };
}

describe('BackgroundJobLauncher', () => {
  it('launch() returns synchronously without throwing', () => {
    const launcher = new BackgroundJobLauncher(makeRunUseCase());
    expect(() => launcher.launch(JobId.generate())).not.toThrow();
  });

  it('awaitAll() resolves after execute completes', async () => {
    const runUseCase = makeRunUseCase();
    const launcher = new BackgroundJobLauncher(runUseCase);
    launcher.launch(JobId.generate());
    await launcher.awaitAll();
    expect(runUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it('awaitAll() waits for all concurrent launches', async () => {
    const runUseCase = makeRunUseCase(10);
    const launcher = new BackgroundJobLauncher(runUseCase);
    launcher.launch(JobId.generate());
    launcher.launch(JobId.generate());
    await launcher.awaitAll();
    expect(runUseCase.execute).toHaveBeenCalledTimes(2);
  });

  it('cancel() invokes the optional onCancel hook', () => {
    const onCancel = vi.fn();
    const launcher = new BackgroundJobLauncher(makeRunUseCase(), undefined, onCancel);
    const jobId = JobId.generate();
    launcher.launch(jobId);
    launcher.cancel(jobId);
    expect(onCancel).toHaveBeenCalledWith(jobId);
  });

  it('launch() catching rejection does not prevent awaitAll from resolving', async () => {
    const runUseCase: RunJobUseCase = {
      execute: vi.fn().mockRejectedValue(new Error('pipeline crashed')),
    };
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const launcher = new BackgroundJobLauncher(runUseCase, logger);
    launcher.launch(JobId.generate());
    await expect(launcher.awaitAll()).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledOnce();
  });
});
