import { createMetricsRepository } from './metrics.repository.js';
import { createMetricsService } from './metrics.service.js';
import { createMetricsController } from './metrics.controller.js';
import { createMetricsRouter } from './metrics.routes.js';

/**
 * Public factory for the `metrics` module.
 * @param {{
 *   db: import('pg').Pool,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   staffOrAdminMiddlewares?: import('express').RequestHandler[]
 * }} deps
 */
export function createMetricsModule({ db, auditService, staffOrAdminMiddlewares = [] }) {
  const metricsRepository = createMetricsRepository({ db });
  const service = createMetricsService({ metricsRepository, auditService });
  const controller = createMetricsController({ metricsService: service });
  const router = createMetricsRouter({ metricsController: controller, staffOrAdminMiddlewares });

  return { router, service };
}
