import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '../../../auth/hooks/useAuth.js';
import { ReportsPage } from './ReportsPage.jsx';
import { reportsApi } from '../../services/reports.api.js';

vi.mock('../../services/reports.api.js', () => ({
  reportsApi: {
    getTab: vi.fn(),
    downloadExport: vi.fn(),
    draftAiSummary: vi.fn(),
    generateDemoData: vi.fn(),
    clearDemoData: vi.fn(),
  },
}));

describe('ReportsPage', () => {
  it('renders executive KPIs, demo banner, and switches tabs cleanly', async () => {
    reportsApi.getTab.mockResolvedValue({
      hasDemoData: true,
      kpis: {
        totalQueries: 300,
        autoResolutionPct: 82.5,
        ticketsCreated: 25,
        helpfulPct: 91,
        avgLatencyMs: 520,
      },
      findings: ['Se atendieron 300 consultas con una tasa de resolución automática del 82.5 %.'],
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <AuthContext.Provider value={{ user: { role: 'admin' } }}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/admin/reportes']}>
            <ReportsPage />
          </MemoryRouter>
        </QueryClientProvider>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText('300')).toBeInTheDocument();
    });
    expect(screen.getByText(/datos de demostración/i)).toBeInTheDocument();
    expect(screen.getByText('82.5 %')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /tickets/i }));
    await waitFor(() => {
      expect(reportsApi.getTab).toHaveBeenCalledWith('tickets', expect.any(Object));
    });
  });
});
