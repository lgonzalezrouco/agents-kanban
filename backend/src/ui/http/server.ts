/// <reference path="./express.d.ts" />
import cors from 'cors';
import express, { type RequestHandler } from 'express';
import { toNodeHandler } from 'better-auth/node';
import type { Env } from '@/config/env.js';
import type { Auth } from '@/infrastructure/auth/createAuth.js';
import { healthRouter } from '@/ui/http/routes/healthRouter.js';
import { createStatusRouter } from '@/ui/http/routes/statusRouter.js';
import { createJobsRouter } from '@/ui/http/routes/jobsRouter.js';
import { createRepositoriesRouter } from '@/ui/http/routes/repositoriesRouter.js';
import { createErrorHandler } from '@/ui/http/middleware/errorHandler.js';
import type { JobsRouterDeps } from '@/ui/http/routes/jobsRouter.js';
import type { RepositoriesRouterDeps } from '@/ui/http/routes/repositoriesRouter.js';
import type { ErrorHandlerLogger } from '@/ui/http/middleware/errorHandler.js';

export type AppDeps = JobsRouterDeps & RepositoriesRouterDeps;

export type CreateAppOptions = {
  env: Env;
  deps: Omit<AppDeps, 'sessionAuth'>;
  logger: ErrorHandlerLogger;
  auth: Auth;
  sessionAuth: RequestHandler;
};

export function createApp({
  env,
  deps,
  logger,
  auth,
  sessionAuth,
}: CreateAppOptions): express.Express {
  const app = express();
  const routerDeps: AppDeps = { ...deps, sessionAuth };

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Last-Event-ID'],
    }),
  );
  app.all('/api/auth/*splat', toNodeHandler(auth));
  app.use(express.json());
  app.use(healthRouter);
  app.use(createStatusRouter({ sessionAuth }));
  app.use(createJobsRouter(routerDeps));
  app.use(createRepositoriesRouter(routerDeps));
  app.use(createErrorHandler(logger));
  return app;
}
