import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubApiTransport } from '@/infrastructure/github/GitHubApiTransport.js';
import { GitHubDefaultBranchReader } from '@/infrastructure/github/GitHubDefaultBranchReader.js';
import { GitHubOpenPullRequestLocator } from '@/infrastructure/github/GitHubOpenPullRequestLocator.js';
import { GitHubUserRepositoryLister } from '@/infrastructure/github/GitHubUserRepositoryLister.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';

const repo = RepositoryUrl.from('owner', 'repo');

function createGitHubReaders() {
  const api = new GitHubApiTransport('token');
  return {
    lister: new GitHubUserRepositoryLister(api),
    defaultBranchReader: new GitHubDefaultBranchReader(api),
    openPullRequestLocator: new GitHubOpenPullRequestLocator(api),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GitHubDefaultBranchReader', () => {
  it('returns default branch from repository metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 }),
        ),
    );

    const { defaultBranchReader } = createGitHubReaders();
    await expect(defaultBranchReader.getDefaultBranch(repo)).resolves.toBe('main');
  });
});

describe('GitHubOpenPullRequestLocator', () => {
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

    const { openPullRequestLocator } = createGitHubReaders();
    const summary = await openPullRequestLocator.findOpenPullRequest(repo, 'cursor/feature');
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

    const { openPullRequestLocator } = createGitHubReaders();
    await expect(openPullRequestLocator.findOpenPullRequest(repo, 'missing')).resolves.toBeNull();
  });
});

describe('GitHubUserRepositoryLister', () => {
  it('lists user repositories from GitHub API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              full_name: 'octocat/Hello-World',
              name: 'Hello-World',
              owner: { login: 'octocat' },
              html_url: 'https://github.com/octocat/Hello-World',
              private: false,
              pushed_at: '2026-05-20T12:00:00.000Z',
            },
            {
              full_name: 'octocat/agents-kanban',
              name: 'agents-kanban',
              owner: { login: 'octocat' },
              html_url: 'https://github.com/octocat/agents-kanban',
              private: true,
              pushed_at: '2026-05-21T12:00:00.000Z',
            },
          ]),
          { status: 200 },
        ),
      ),
    );

    const { lister } = createGitHubReaders();
    const repos = await lister.listUserRepos();
    expect(repos).toHaveLength(2);
    expect(repos[0]?.fullName).toBe('octocat/Hello-World');
    expect(repos[1]?.isPrivate).toBe(true);
  });

  it('filters repositories by query', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              full_name: 'octocat/Hello-World',
              name: 'Hello-World',
              owner: { login: 'octocat' },
              html_url: 'https://github.com/octocat/Hello-World',
              private: false,
              pushed_at: '2026-05-20T12:00:00.000Z',
            },
            {
              full_name: 'octocat/agents-kanban',
              name: 'agents-kanban',
              owner: { login: 'octocat' },
              html_url: 'https://github.com/octocat/agents-kanban',
              private: true,
              pushed_at: '2026-05-21T12:00:00.000Z',
            },
          ]),
          { status: 200 },
        ),
      ),
    );

    const { lister } = createGitHubReaders();
    const repos = await lister.listUserRepos('agents');
    expect(repos).toHaveLength(1);
    expect(repos[0]?.name).toBe('agents-kanban');
  });

  it('throws DomainError when listUserRepos fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 }),
        ),
    );

    const { lister } = createGitHubReaders();
    await expect(lister.listUserRepos()).rejects.toThrow(/listUserRepos failed \(401\)/);
  });
});
