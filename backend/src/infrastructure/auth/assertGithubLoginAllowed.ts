import { APIError } from 'better-auth';
import { isGithubLoginAllowed } from '@/infrastructure/auth/parseAllowedGithubLogins.js';

export function assertGithubLoginAllowed(
  user: Record<string, unknown>,
  allowedLogins: readonly string[],
): void {
  const login = user.githubLogin;
  const githubLogin = typeof login === 'string' && login.length > 0 ? login : undefined;
  if (!githubLogin || !isGithubLoginAllowed(githubLogin, allowedLogins)) {
    throw new APIError('FORBIDDEN', {
      message: 'GitHub login is not allowed to sign in',
    });
  }
}
