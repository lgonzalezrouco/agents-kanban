// backend/tests/integration/sseClient.ts
import * as http from 'node:http';

export interface SseFrame {
  id?: number;
  event?: string;
  data?: unknown;
  raw: string;
}

export async function collectSseFrames(
  server: http.Server,
  path: string,
  headers: Record<string, string>,
  frameCount: number,
): Promise<SseFrame[]> {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    const req = http.request({ host: '127.0.0.1', port, path, headers }, (res) => {
      const frames: SseFrame[] = [];
      let buffer = '';

      res.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          if (!part.trim() || part.startsWith(': ')) continue;
          const frame: SseFrame = { raw: part };
          for (const line of part.split('\n')) {
            if (line.startsWith('id: ')) frame.id = parseInt(line.slice(4), 10);
            else if (line.startsWith('event: ')) frame.event = line.slice(7);
            else if (line.startsWith('data: ')) {
              try {
                frame.data = JSON.parse(line.slice(6));
              } catch {
                frame.data = line.slice(6);
              }
            }
          }
          frames.push(frame);
          if (frames.length >= frameCount) {
            req.destroy();
            resolve(frames);
          }
        }
      });

      res.on('error', reject);
    });

    req.on('error', (e) => {
      if ((e as NodeJS.ErrnoException).code !== 'ECONNRESET') reject(e);
    });

    req.end();
  });
}
