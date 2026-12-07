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

  return router;
}
