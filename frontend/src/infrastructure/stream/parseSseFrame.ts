import type { SseJobEvent } from '@/model/job/ports/JobEventStreamPort.js';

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
  if (!event || !dataLine) return null;
  const data = JSON.parse(dataLine) as Record<string, unknown>;
  return { id: id ?? '', event, data };
}
