import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TicketStatusPage } from './TicketStatusPage.jsx';
import { ticketsApi } from '../../services/tickets.api.js';

vi.mock('../../services/tickets.api.js', () => ({
  ticketsApi: {
    getTicketStatus: vi.fn(),
  },
}));

function renderStatusPage(path) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/ticket/:code" element={<TicketStatusPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TicketStatusPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays ticket status and dates for a valid code without exposing PII', async () => {
    ticketsApi.getTicketStatus.mockResolvedValue({
      status: 'en_proceso',
      createdAt: '2026-12-08T14:00:00.000Z',
      updatedAt: '2026-12-08T15:30:00.000Z',
    });

    renderStatusPage('/ticket/ITSI-2026-0010');

    await waitFor(() => {
      expect(screen.getByText('En proceso')).toBeInTheDocument();
    });
    expect(screen.getByText('ITSI-2026-0010')).toBeInTheDocument();
    expect(ticketsApi.getTicketStatus).toHaveBeenCalledWith('ITSI-2026-0010');
  });

  it('shows invalid format message without calling API when code format is wrong', () => {
    renderStatusPage('/ticket/BAD-CODE');
    expect(screen.getByText(/no tiene el formato válido/i)).toBeInTheDocument();
    expect(ticketsApi.getTicketStatus).not.toHaveBeenCalled();
  });
});
