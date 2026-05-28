import { Router } from 'express';
import { sharedSecretAuth } from '@/ui/http/middleware/sharedSecretAuth.js';

export function createStatusRouter(deps: { secret: string }): Router {
  const router = Router();
  router.get('/api/status', sharedSecretAuth(deps.secret), (_req, res) => {
    res.json({ status: 'ok', service: 'agent-dashboard-backend' });
  });
  return router;
}
