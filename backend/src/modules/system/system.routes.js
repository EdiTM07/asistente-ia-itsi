import { Router } from 'express';

/**
 * Defines HTTP routes for the system module.
 * @param {{ systemController: ReturnType<import('./system.controller.js').createSystemController>, adminMiddlewares?: import('express').RequestHandler[] }} deps
 * @returns {import('express').Router}
 */
export function createSystemRouter({ systemController, adminMiddlewares = [] }) {
  const router = Router();

  router.get('/health', systemController.getHealth);
  router.get('/admin/system/verify', ...adminMiddlewares, systemController.verifySystem);
  router.post('/admin/system/sample-data', ...adminMiddlewares, systemController.loadSampleData);
  router.delete('/admin/system/sample-data', ...adminMiddlewares, systemController.clearSampleData);

  return router;
}
