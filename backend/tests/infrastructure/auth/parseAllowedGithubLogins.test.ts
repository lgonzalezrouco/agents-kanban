import { describe, expect, it } from 'vitest';
import {
  isGithubLoginAllowed,
  parseAllowedGithubLogins,
} from '@/infrastructure/auth/parseAllowedGithubLogins.js';

describe('parseAllowedGithubLogins', () => {
  it('parses comma-separated logins case-insensitively', () => {
    const allowed = parseAllowedGithubLogins(' Octocat, foo ');
    expect(isGithubLoginAllowed('octocat', allowed)).toBe(true);
    expect(isGithubLoginAllowed('foo', allowed)).toBe(true);
    expect(isGithubLoginAllowed('bar', allowed)).toBe(false);
  });
});
