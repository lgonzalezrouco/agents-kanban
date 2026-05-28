import { Router, type RequestHandler } from 'express';

export function createStatusRouter(deps: { sessionAuth: RequestHandler }): Router {
  const router = Router();
  router.get('/api/status', deps.sessionAuth, (_req, res) => {
    res.json({ status: 'ok', service: 'agent-dashboard-backend' });
  });
  return router;
}
