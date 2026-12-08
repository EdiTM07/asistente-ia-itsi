import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import {
  aiSummaryBodySchema,
  reportExportQuerySchema,
  reportQuerySchema,
} from './reports.schemas.js';

export function createReportsRouter({
  reportsController,
  staffOrAdminMiddlewares,
  adminMiddlewares,
}) {
  const router = Router();
  const qv = validate({ query: reportQuerySchema });

  router.get(
    '/admin/reports/executive',
    ...staffOrAdminMiddlewares,
    qv,
    reportsController.executive,
  );
  router.get('/admin/reports/usage', ...staffOrAdminMiddlewares, qv, reportsController.usage);
  router.get('/admin/reports/topics', ...staffOrAdminMiddlewares, qv, reportsController.topics);
  router.get('/admin/reports/gaps', ...staffOrAdminMiddlewares, qv, reportsController.gaps);
  router.get('/admin/reports/tickets', ...staffOrAdminMiddlewares, qv, reportsController.tickets);
  router.get(
    '/admin/reports/satisfaction',
    ...staffOrAdminMiddlewares,
    qv,
    reportsController.satisfaction,
  );
  router.get(
    '/admin/reports/documents',
    ...staffOrAdminMiddlewares,
    qv,
    reportsController.documents,
  );
  router.get('/admin/reports/ai', ...staffOrAdminMiddlewares, qv, reportsController.ai);
  router.get(
    '/admin/reports/export',
    ...staffOrAdminMiddlewares,
    validate({ query: reportExportQuerySchema }),
    reportsController.exportData,
  );
  router.post(
    '/admin/reports/ai-summary',
    ...staffOrAdminMiddlewares,
    validate({ body: aiSummaryBodySchema }),
    reportsController.aiSummary,
  );
  router.post('/admin/reports/demo-data', ...adminMiddlewares, reportsController.generateDemo);
  router.delete('/admin/reports/demo-data', ...adminMiddlewares, reportsController.clearDemo);

  return router;
}
