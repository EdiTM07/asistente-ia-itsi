import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DashboardPage } from './DashboardPage.jsx';
import { dashboardApi } from '../../services/dashboard.api.js';

vi.mock('../../services/dashboard.api.js', () => ({
  dashboardApi: {
    getSummary: vi.fn(),
    getTimeseries: vi.fn(),
  },
}));

describe('DashboardPage', () => {
  it('renders KPI stat cards and daily timeseries bars', async () => {
    dashboardApi.getSummary.mockResolvedValue({
      summary: {
        queriesToday: 12,
        queries7d: 84,
        queries30d: 310,
        answeredWithSourcesPct: 87.5,
        escalatedPct: 12.5,
        helpfulPct: 92,
        openTickets: 3,
        activeDocuments: 14,
        totalChunks: 128,
      },
    });
    dashboardApi.getTimeseries.mockResolvedValue({
      series: [{ date: '2026-12-08', total: 12 }],
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <DashboardPage />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('84')).toBeInTheDocument();
    });
    expect(screen.getByText('87.5 %')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
  });
});
