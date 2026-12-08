import { createReportsRepository } from './reports.repository.js';
import { createReportsService } from './reports.service.js';
import { createReportsController } from './reports.controller.js';
import { createReportsRouter } from './reports.routes.js';

export function createReportsModule({
  db,
  settingsService,
  llmProvider,
  auditService,
  staffOrAdminMiddlewares,
  adminMiddlewares,
}) {
  const repository = createReportsRepository({ db });
  const service = createReportsService({
    reportsRepository: repository,
    settingsService,
    llmProvider,
    auditService,
  });
  const controller = createReportsController({ reportsService: service });
  const router = createReportsRouter({
    reportsController: controller,
    staffOrAdminMiddlewares,
    adminMiddlewares,
  });

  return { router, service };
}
