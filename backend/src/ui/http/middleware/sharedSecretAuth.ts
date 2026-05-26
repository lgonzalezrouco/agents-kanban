import type { RequestHandler } from 'express';

export function sharedSecretAuth(expectedSecret: string): RequestHandler {
  return (req, res, next) => {
    const apiKey = req.header('X-Api-Key');
    if (apiKey !== expectedSecret) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  };
}
