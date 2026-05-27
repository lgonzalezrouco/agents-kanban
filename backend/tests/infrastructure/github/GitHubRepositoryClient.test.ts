import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubRepositoryClient } from '@/infrastructure/github/GitHubRepositoryClient.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';

const repo = RepositoryUrl.from('owner', 'repo');

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GitHubRepositoryClient', () => {
  it('returns default branch from repository metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 }),
        ),
    );

    const client = new GitHubRepositoryClient('token');
    await expect(client.getDefaultBranch(repo)).resolves.toBe('main');
  });

  it('returns the first open pull request for a head branch', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              number: 7,
              html_url: 'https://github.com/owner/repo/pull/7',
              head: { ref: 'cursor/feature' },
            },
          ]),
          { status: 200 },
        ),
      ),
    );

    const client = new GitHubRepositoryClient('token');
    const summary = await client.findOpenPullRequest(repo, 'cursor/feature');
    expect(summary).toEqual({
      number: 7,
      url: 'https://github.com/owner/repo/pull/7',
      branch: 'cursor/feature',
    });
  });

  it('returns null when no open pull request matches', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify([]), { status: 200 })),
    );

    const client = new GitHubRepositoryClient('token');
    await expect(client.findOpenPullRequest(repo, 'missing')).resolves.toBeNull();
  });
});
