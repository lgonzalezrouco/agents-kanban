import { APIError } from 'better-auth';
import { isGithubLoginAllowed } from '@/infrastructure/auth/parseAllowedGithubLogins.js';

export function assertGithubLoginAllowed(
  user: Record<string, unknown>,
  allowedLogins: readonly string[],
): void {
  if (
    typeof user.githubLogin !== 'string' ||
    !isGithubLoginAllowed(user.githubLogin, allowedLogins)
  ) {
    throw new APIError('FORBIDDEN', {
      message: 'GitHub login is not allowed to sign in',
    });
  }
}
