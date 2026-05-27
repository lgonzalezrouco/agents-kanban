import { describe, expect, it } from 'vitest';
import { JobId } from '@/model/job/JobId.js';
import { mapSdkMessageToProgress } from '@/infrastructure/sdk/mapSdkMessageToProgress.js';
import { JobProgressed } from '@/model/job/events/JobProgressed.js';

describe('mapSdkMessageToProgress', () => {
  it('maps assistant text blocks to JobProgressed', () => {
    const jobId = JobId.generate();
    const progress = mapSdkMessageToProgress(jobId, 'plan', {
      type: 'assistant',
      agent_id: 'bc-1',
      run_id: 'run-1',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'Step one' }],
      },
    });

    expect(progress).toBeInstanceOf(JobProgressed);
    expect(progress?.kind).toBe('assistant');
    expect(progress?.text).toBe('Step one');
  });

  it('omits raw tool call args from progress details', () => {
    const jobId = JobId.generate();
    const progress = mapSdkMessageToProgress(jobId, 'implement', {
      type: 'tool_call',
      agent_id: 'bc-1',
      run_id: 'run-1',
      call_id: 'call-1',
      name: 'edit_file',
      status: 'running',
      args: { prompt: 'large private payload' },
    });

    expect(progress?.detail).toEqual({
      callId: 'call-1',
      status: 'running',
    });
  });
});
