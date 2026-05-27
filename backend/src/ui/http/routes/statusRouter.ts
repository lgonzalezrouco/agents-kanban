import { Router } from 'express';
import type { Env } from '@/shared/Env.js';
import { sharedSecretAuth } from '@/ui/http/middleware/sharedSecretAuth.js';

export function createStatusRouter(env: Env): Router {
  const router = Router();
  router.get('/api/status', sharedSecretAuth(env.DASHBOARD_SECRET), (_req, res) => {
    res.json({ status: 'ok', service: 'agent-dashboard-backend' });
  });
  return router;
}
