import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for dashboard metrics and unanswered questions.
 * @param {{ metricsService: ReturnType<import('./metrics.service.js').createMetricsService> }} deps
 */
export function createMetricsController({ metricsService }) {
  return {
    async getSummary(_req, res, next) {
      try {
        const summary = await metricsService.getSummary();
        return sendOk(res, { summary });
      } catch (err) {
        return next(err);
      }
    },

    async getTimeseries(req, res, next) {
      try {
        const data = await metricsService.getTimeseries(req.validated.query.range);
        return sendOk(res, data);
      } catch (err) {
        return next(err);
      }
    },

    async getUnanswered(req, res, next) {
      try {
        const questions = await metricsService.getUnansweredQuestions(req.validated.query.limit);
        return sendOk(res, { questions });
      } catch (err) {
        return next(err);
      }
    },

    async markHandled(req, res, next) {
      try {
        const result = await metricsService.markQuestionHandled(
          req.validated.params.id,
          req.user.id,
        );
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
