import { betterAuth } from 'better-auth';
import type { AuthEnv } from '@/infrastructure/auth/AuthEnv.js';
import { assertGithubLoginAllowed } from '@/infrastructure/auth/assertGithubLoginAllowed.js';
import { getAuthPool } from '@/infrastructure/auth/createAuthPool.js';

export function createAuth(env: AuthEnv) {
  const allowedLogins = env.AUTH_ALLOWED_GITHUB_LOGINS;

  return betterAuth({
    database: getAuthPool(env),
    appName: 'Agent Dashboard',
    trustedOrigins: [
      env.CORS_ORIGIN,
      ...(env.NODE_ENV !== 'production' ? ['http://localhost:5173'] : []),
    ],
    socialProviders: {
      github: {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
        mapProfileToUser: (profile) => ({
          githubLogin: profile.login.toLowerCase(),
        }),
      },
    },
    user: {
      additionalFields: {
        githubLogin: {
          type: 'string',
          required: false,
        },
      },
    },
    session: {
      storeSessionInDatabase: true,
      expiresIn: 60 * 60 * 24 * 7,
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production',
      // Vercel (frontend) and Railway (backend) are different sites; Lax cookies are not
      // sent on cross-site XHR, so the session must use SameSite=None in production.
      ...(env.NODE_ENV === 'production'
        ? { defaultCookieAttributes: { sameSite: 'none', secure: true, partitioned: true } }
        : {}),
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
    },
    databaseHooks: {
      user: {
        create: {
          before: (user) => {
            // Sync exceptions in async callbacks are automatically converted to rejected promises by Node.
            assertGithubLoginAllowed(user, allowedLogins);
            return Promise.resolve();
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
