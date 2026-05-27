import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { jobId } from '@/model/job/JobId';
import type { JobCardState } from '@/model/job/JobCardState';
import { AgentCard } from '@/ui/components/kanban/AgentCard';

function makeCard(overrides: Partial<JobCardState> = {}): JobCardState {
  return {
    id: jobId('job-1'),
    task: 'Fix the authentication flow',
    repository: 'owner/repo',
    status: 'Pending',
    stage: 'Plan',
    logTail: [],
    plan: null,
    pullRequest: null,
    review: null,
    error: null,
    reviewFailedBanner: null,
    streamConnected: false,
    actionError: null,
    ...overrides,
  };
}

describe('AgentCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows plan markdown and Approve when WaitingApproval', () => {
    const onApprove = vi.fn();
    render(
      <AgentCard
        card={makeCard({
          status: 'WaitingApproval',
          stage: 'Plan',
          plan: {
            markdown: '## Plan overview\n\nImplement the gate.',
            producedAt: '2026-05-27T00:00:00.000Z',
          },
        })}
        onApprove={onApprove}
        onCancel={vi.fn()}
        isActionPending={false}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Plan overview' })).toBeInTheDocument();
    const approve = screen.getByRole('button', { name: /approve/i });
    expect(approve).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('shows log tail and Cancel when Running', () => {
    render(
      <AgentCard
        card={makeCard({
          status: 'Running',
          stage: 'Implement',
          logTail: ['Building feature…', 'Tests passing'],
        })}
        onApprove={vi.fn()}
        onCancel={vi.fn()}
        isActionPending={false}
      />,
    );

    expect(screen.getByText(/Building feature/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
  });

  it('shows PR link when Done with pull request', () => {
    render(
      <AgentCard
        card={makeCard({
          status: 'Done',
          pullRequest: {
            number: 42,
            url: 'https://github.com/owner/repo/pull/42',
            branch: 'agent/job-1',
          },
        })}
        onApprove={vi.fn()}
        onCancel={vi.fn()}
        isActionPending={false}
      />,
    );

    const link = screen.getByRole('link', { name: /pull request/i });
    expect(link).toHaveAttribute('href', 'https://github.com/owner/repo/pull/42');
  });

  it('shows review failed banner when set', () => {
    render(
      <AgentCard
        card={makeCard({
          status: 'Done',
          reviewFailedBanner: 'reviewer down',
        })}
        onApprove={vi.fn()}
        onCancel={vi.fn()}
        isActionPending={false}
      />,
    );

    expect(screen.getByText('reviewer down')).toBeInTheDocument();
  });
});
