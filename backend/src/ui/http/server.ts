import cors from 'cors';
import express from 'express';
import type { Env } from '@/config/env.js';
import { healthRouter } from '@/ui/http/routes/healthRouter.js';
import { createStatusRouter } from '@/ui/http/routes/statusRouter.js';

export function createApp(env: Env): express.Express {
  const app = express();
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Api-Key'],
    }),
  );
  app.use(healthRouter);
  app.use(createStatusRouter(env));
  return app;
}
