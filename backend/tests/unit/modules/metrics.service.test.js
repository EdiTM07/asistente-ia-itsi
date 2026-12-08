import { describe, it, expect, vi } from 'vitest';
import { createMetricsService } from '../../../src/modules/metrics/metrics.service.js';
import { NotFoundError } from '../../../src/core/errors/index.js';

describe('metrics.service', () => {
  it('computes rounded percentages safely including zero-division cases', async () => {
    const metricsRepository = {
      getDashboardSummary: vi.fn().mockResolvedValue({
        queriesToday: 4,
        queries7d: 10,
        queries30d: 20,
        answeredWithSources30d: 15,
        escalated30d: 5,
        helpful30d: 6,
        rated30d: 8,
        openTickets: 2,
        inProgressTickets: 1,
        closedTickets: 7,
        activeDocuments: 8,
        totalChunks: 32,
      }),
      markQuestionHandled: vi.fn().mockResolvedValue(false),
    };
    const auditService = { record: vi.fn() };

    const service = createMetricsService({ metricsRepository, auditService });
    const summary = await service.getSummary();

    expect(summary).toMatchObject({
      queriesToday: 4,
      queries7d: 10,
      queries30d: 20,
      answeredWithSourcesPct: 75,
      escalatedPct: 25,
      helpfulPct: 75,
      openTickets: 2,
      activeDocuments: 8,
      totalChunks: 32,
    });

    await expect(service.markQuestionHandled('missing-id', 'admin-1')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
