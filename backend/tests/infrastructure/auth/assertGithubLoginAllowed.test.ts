import { describe, expect, it } from 'vitest';
import { assertGithubLoginAllowed } from '@/infrastructure/auth/assertGithubLoginAllowed.js';

describe('assertGithubLoginAllowed', () => {
  const allowedLogins = ['octocat', 'alice'];

  it('does not throw when the login is in the allowlist', () => {
    expect(() => assertGithubLoginAllowed({ githubLogin: 'octocat' }, allowedLogins)).not.toThrow();
  });

  it('throws when the login is not in the allowlist', () => {
    expect(() => assertGithubLoginAllowed({ githubLogin: 'eve' }, allowedLogins)).toThrow();
  });

  it('throws when githubLogin is missing from the user object', () => {
    expect(() => assertGithubLoginAllowed({}, allowedLogins)).toThrow();
  });

  it('throws when githubLogin is an empty string', () => {
    expect(() => assertGithubLoginAllowed({ githubLogin: '' }, allowedLogins)).toThrow();
  });

  it('thrown error has FORBIDDEN status for disallowed login', () => {
    let caught: unknown;
    try {
      assertGithubLoginAllowed({ githubLogin: 'eve' }, allowedLogins);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeDefined();
    expect((caught as { status: string }).status).toBe('FORBIDDEN');
  });
});
