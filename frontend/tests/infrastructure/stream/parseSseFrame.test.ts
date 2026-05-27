import { describe, expect, it } from 'vitest';
import { parseSseFrame } from '@/infrastructure/stream/parseSseFrame';

describe('parseSseFrame', () => {
  it('parses id, event, and JSON data from a frame', () => {
    const raw = 'id: 42\nevent: JobProgressed\ndata: {"jobId":"j1","text":"hi"}\n\n';
    const frame = parseSseFrame(raw);
    expect(frame).toEqual({
      id: '42',
      event: 'JobProgressed',
      data: { jobId: 'j1', text: 'hi' },
    });
  });
});
