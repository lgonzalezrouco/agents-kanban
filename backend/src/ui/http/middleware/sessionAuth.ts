import type { RequestHandler } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import type { SessionReader } from '@/ui/http/authTypes.js';

export function createSessionAuth(auth: SessionReader): RequestHandler {
  return async (req, res, next) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    req.authSession = session;
    next();
  };
}
