import type { SDKMessage } from '@cursor/sdk';
import type { JobProgressPhase } from '@/model/job/events/JobProgressed.js';
import { JobProgressed } from '@/model/job/events/JobProgressed.js';
import type { JobId } from '@/model/job/JobId.js';

function extractAssistantText(message: SDKMessage): string | null {
  if (message.type !== 'assistant') return null;
  const parts: string[] = [];
  for (const block of message.message.content) {
    if (block.type === 'text' && block.text.length > 0) {
      parts.push(block.text);
    }
  }
  if (parts.length === 0) return null;
  return parts.join('');
}

export function mapSdkMessageToProgress(
  jobId: JobId,
  phase: JobProgressPhase,
  message: SDKMessage,
): JobProgressed | null {
  if (message.type === 'assistant') {
    const text = extractAssistantText(message);
    if (!text) return null;
    return new JobProgressed(jobId, phase, 'assistant', text, null);
  }

  if (message.type === 'thinking') {
    return new JobProgressed(jobId, phase, 'thinking', message.text, null);
  }

  if (message.type === 'status') {
    return new JobProgressed(jobId, phase, 'status', message.status, {
      ...(message.message !== undefined ? { message: message.message } : {}),
    });
  }

  if (message.type === 'task') {
    const text = message.text ?? message.status ?? 'task';
    return new JobProgressed(jobId, phase, 'task', text, null);
  }

  if (message.type === 'tool_call') {
    return new JobProgressed(jobId, phase, 'tool_call', message.name, {
      callId: message.call_id,
      status: message.status,
    });
  }

  return null;
}
