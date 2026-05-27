import cors from 'cors';
import express from 'express';
import type { Env } from '@/config/env.js';
import { healthRouter } from '@/ui/http/routes/healthRouter.js';
import { createStatusRouter } from '@/ui/http/routes/statusRouter.js';
import { createJobsRouter } from '@/ui/http/routes/jobsRouter.js';
import { createErrorHandler } from '@/ui/http/middleware/errorHandler.js';
import type { JobsRouterDeps } from '@/ui/http/routes/jobsRouter.js';
import type { ErrorHandlerLogger } from '@/ui/http/middleware/errorHandler.js';

export function createApp(
  env: Env,
  deps: Omit<JobsRouterDeps, 'secret'>,
  logger: ErrorHandlerLogger,
): express.Express {
  const app = express();
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Api-Key', 'Last-Event-ID'],
    }),
  );
  app.use(express.json());
  app.use(healthRouter);
  app.use(createStatusRouter(env));
  app.use(createJobsRouter({ ...deps, secret: env.DASHBOARD_SECRET }));
  app.use(createErrorHandler(logger));
  return app;
}
