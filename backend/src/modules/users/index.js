import { createUserRepository } from './user.repository.js';
import { createUserService } from './user.service.js';
import { createUserController } from './user.controller.js';
import { createUserRouter } from './user.routes.js';

/**
 * Public factory for the `users` module.
 * @param {{
 *   db: import('pg').Pool,
 *   identityProvider: import('../../core/ports/identity-provider.port.js').IdentityProvider,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   adminMiddlewares?: import('express').RequestHandler[]
 * }} deps
 */
export function createUsersModule({ db, identityProvider, auditService, adminMiddlewares = [] }) {
  const userRepository = createUserRepository({ db });
  const userService = createUserService({ userRepository, identityProvider, auditService });
  const userController = createUserController({ userService });
  const router = createUserRouter({ userController, adminMiddlewares });

  return { router, service: userService };
}
