import type { SseJobEvent } from '@/model/job/ports/JobEventStreamPort.js';

export function parseSseMessage(
  event: string | undefined,
  data: string | undefined,
  id?: string,
): SseJobEvent | null {
  if (!event || !data || event === 'heartbeat') return null;
  const parsed = JSON.parse(data) as Record<string, unknown>;
  return { id: id ?? '', event, data: parsed };
}

export function parseSseFrame(raw: string): SseJobEvent | null {
  const lines = raw.split('\n');
  let id: string | undefined;
  let event: string | undefined;
  let dataLine: string | undefined;
  for (const line of lines) {
    if (line.startsWith('id:')) id = line.slice(3).trim();
    if (line.startsWith('event:')) event = line.slice(6).trim();
    if (line.startsWith('data:')) dataLine = line.slice(5).trim();
  }
  return parseSseMessage(event, dataLine, id);
}
