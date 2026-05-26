import cors from 'cors';
import express from 'express';
import type { Env } from '../../shared/Env.js';
import { healthRouter } from './routes/healthRouter.js';
import { createStatusRouter } from './routes/statusRouter.js';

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
