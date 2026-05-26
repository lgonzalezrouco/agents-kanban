import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GetStatusService } from '../src/application/GetStatusService';
import { HomePage } from '../src/ui/pages/HomePage';

describe('HomePage', () => {
  it('renders backend status after load', async () => {
    const getStatusService = new GetStatusService(
      vi.fn().mockResolvedValue({
        status: 'ok',
        service: 'agent-dashboard-backend',
      }),
    );
    render(<HomePage getStatusService={getStatusService} />);
    expect(await screen.findByText(/agent-dashboard-backend/)).toBeInTheDocument();
  });
});
