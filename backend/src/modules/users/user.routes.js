import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { createUserBodySchema, updateUserBodySchema, userIdParamsSchema } from './user.schemas.js';

/**
 * Defines admin routes for user management (`/admin/users`).
 * @param {{ userController: ReturnType<import('./user.controller.js').createUserController>, adminMiddlewares: import('express').RequestHandler[] }} deps
 * @returns {import('express').Router}
 */
export function createUserRouter({ userController, adminMiddlewares }) {
  const router = Router();

  router.get('/admin/users', ...adminMiddlewares, userController.listUsers);
  router.post(
    '/admin/users',
    ...adminMiddlewares,
    validate({ body: createUserBodySchema }),
    userController.createUser,
  );
  router.patch(
    '/admin/users/:id',
    ...adminMiddlewares,
    validate({ params: userIdParamsSchema, body: updateUserBodySchema }),
    userController.updateUser,
  );

  return router;
}
