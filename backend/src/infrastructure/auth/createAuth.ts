import { APIError, betterAuth } from 'better-auth';
import type { AuthEnv } from '@/infrastructure/auth/AuthEnv.js';
import { getAuthPool } from '@/infrastructure/auth/createAuthPool.js';
import { isGithubLoginAllowed } from '@/infrastructure/auth/parseAllowedGithubLogins.js';

function readGithubLogin(user: Record<string, unknown>): string | undefined {
  const value = user.githubLogin;
  return typeof value === 'string' ? value : undefined;
}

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
            const githubLogin = readGithubLogin(user);
            if (!githubLogin || !isGithubLoginAllowed(githubLogin, allowedLogins)) {
              return Promise.reject(
                new APIError('FORBIDDEN', {
                  message: 'GitHub login is not allowed to sign in',
                }),
              );
            }
            return Promise.resolve();
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
