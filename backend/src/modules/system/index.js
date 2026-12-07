import { createSystemRepository } from './system.repository.js';
import { createSystemService } from './system.service.js';
import { createSystemController } from './system.controller.js';
import { createSystemRouter } from './system.routes.js';

/**
 * Public factory for the `system` module.
 * @param {{ db: import('pg').Pool, storageBucket: string, adminMiddlewares?: import('express').RequestHandler[] }} deps
 * @returns {{ router: import('express').Router, service: ReturnType<typeof createSystemService> }}
 */
export function createSystemModule({ db, storageBucket, adminMiddlewares = [] }) {
  const systemRepository = createSystemRepository({ db });
  const systemService = createSystemService({ systemRepository, storageBucket });
  const systemController = createSystemController({ systemService });
  const router = createSystemRouter({ systemController, adminMiddlewares });

  return { router, service: systemService };
}
