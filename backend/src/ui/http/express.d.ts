import type { Auth } from '@/infrastructure/auth/createAuth.js';

type AuthSession = NonNullable<Awaited<ReturnType<Auth['api']['getSession']>>>;

declare global {
  namespace Express {
    interface Request {
      authSession: AuthSession;
    }
  }
}

export {};
