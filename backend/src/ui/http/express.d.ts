import type { AuthSession } from '@/ui/http/authTypes.js';

declare global {
  namespace Express {
    interface Request {
      authSession: AuthSession;
    }
  }
}

export {};
