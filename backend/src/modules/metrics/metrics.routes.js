import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import {
  questionMessageIdParamsSchema,
  timeseriesQuerySchema,
  unansweredQuerySchema,
} from './metrics.schemas.js';

/**
 * Defines staff/admin routes for metrics and unanswered questions.
 * @param {{
 *   metricsController: ReturnType<import('./metrics.controller.js').createMetricsController>,
 *   staffOrAdminMiddlewares: import('express').RequestHandler[]
 * }} deps
 */
export function createMetricsRouter({ metricsController, staffOrAdminMiddlewares }) {
  const router = Router();

  router.get('/admin/metrics/summary', ...staffOrAdminMiddlewares, metricsController.getSummary);
  router.get(
    '/admin/metrics/timeseries',
    ...staffOrAdminMiddlewares,
    validate({ query: timeseriesQuerySchema }),
    metricsController.getTimeseries,
  );
  router.get(
    '/admin/questions/unanswered',
    ...staffOrAdminMiddlewares,
    validate({ query: unansweredQuerySchema }),
    metricsController.getUnanswered,
  );
  router.patch(
    '/admin/questions/:id/handled',
    ...staffOrAdminMiddlewares,
    validate({ params: questionMessageIdParamsSchema }),
    metricsController.markHandled,
  );

  return router;
}
