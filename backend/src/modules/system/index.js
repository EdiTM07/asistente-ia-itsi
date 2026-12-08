import { createSystemRepository } from './system.repository.js';
import { createSystemService } from './system.service.js';
import { createSystemController } from './system.controller.js';
import { createSystemRouter } from './system.routes.js';

/**
 * Public factory for the `system` module.
 * @param {{
 *   db: import('pg').Pool,
 *   storageBucket: string,
 *   documentsService?: { uploadSingle: (input: object) => Promise<object>, remove: (id: string, actorId: string | null) => Promise<void> },
 *   keyFactsService?: { importCsv: (input: object) => Promise<{ importedCount: number }> },
 *   settingsService?: { update: (partial: Record<string, unknown>, actorId: string | null) => Promise<unknown> },
 *   auditService?: { record: (entry: object) => Promise<void> },
 *   adminMiddlewares?: import('express').RequestHandler[],
 *   seedsDir?: string
 * }} deps
 */
export function createSystemModule({
  db,
  storageBucket,
  documentsService,
  keyFactsService,
  settingsService,
  auditService,
  adminMiddlewares = [],
  seedsDir,
}) {
  const systemRepository = createSystemRepository({ db });
  const service = createSystemService({
    systemRepository,
    storageBucket,
    documentsService,
    keyFactsService,
    settingsService,
    auditService,
    seedsDir,
  });
  const controller = createSystemController({ systemService: service });
  const router = createSystemRouter({ systemController: controller, adminMiddlewares });

  return { router, service };
}
