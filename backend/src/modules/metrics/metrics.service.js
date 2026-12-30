import { NotFoundError } from '../../core/errors/index.js';

/**
 * Computes a rounded percentage (0-100) safely avoiding division by zero.
 * @param {number} part
 * @param {number} total
 * @returns {number}
 */
function pct(part, total) {
  if (!total || total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
}

/**
 * Creates the metrics service for dashboard KPIs, daily timeseries, and unanswered questions.
 * @param {{
 *   metricsRepository: ReturnType<import('./metrics.repository.js').createMetricsRepository>,
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createMetricsService({ metricsRepository, auditService }) {
  return {
    async getSummary() {
      const raw = await metricsRepository.getDashboardSummary();
      return {
        queriesToday: raw.queriesToday,
        queries7d: raw.queries7d,
        queries30d: raw.queries30d,
        answeredWithSourcesPct: pct(raw.answeredWithSources30d, raw.queries30d),
        escalatedPct: pct(raw.escalated30d, raw.queries30d),
        helpfulPct: pct(raw.helpful30d, raw.rated30d),
        ratedCount30d: raw.rated30d,
        confidenceDistribution: {
          alta: raw.confidenceHigh ?? 0,
          media: raw.confidenceMedium ?? 0,
          baja: raw.confidenceLow ?? 0,
        },
        openTickets: raw.openTickets,
        inProgressTickets: raw.inProgressTickets,
        closedTickets: raw.closedTickets,
        activeDocuments: raw.activeDocuments,
        totalChunks: raw.totalChunks,
      };
    },

    async getTimeseries(range = '14d') {
      const days = range === '30d' ? 30 : range === '14d' ? 14 : 7;
      const series = await metricsRepository.getDailyTimeseries(days);
      return { range, days, series };
    },

    async getUnansweredQuestions(limit = 50) {
      return metricsRepository.getGroupedUnansweredQuestions(limit);
    },

    async markQuestionHandled(messageId, actorId) {
      const ok = await metricsRepository.markQuestionHandled(messageId);
      if (!ok) {
        throw new NotFoundError('El mensaje especificado no existe.');
      }
      await auditService.record({
        userId: actorId,
        action: 'question.handled',
        entity: 'messages',
        entityId: messageId,
      });
      return { ok: true };
    },
  };
}
