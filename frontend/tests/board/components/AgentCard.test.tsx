import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AgentCard } from '@/board/components/kanban/AgentCard';
import type { JobCardState } from '@/model/job/JobCardState';
import { jobId } from '@/model/job/JobId';

const baseCard: JobCardState = {
  id: jobId('j1'),
  task: 'Fix the bug',
  repository: 'owner/repo',
  status: 'WaitingApproval',
  stage: 'Plan',
  logTail: [],
  plan: { markdown: '# Plan\n\nDo the thing' },
  pullRequest: null,
  review: null,
  error: null,
  reviewFailedBanner: null,
  streamConnected: false,
  actionError: null,
};

describe('AgentCard', () => {
  it('shows approve when waiting for approval', async () => {
    render(
      <AgentCard
        card={baseCard}
        onApprove={() => undefined}
        onCancel={() => undefined}
        isActionPending={false}
      />,
    );
    expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Do the thing')).toBeInTheDocument();
    });
  });
});
