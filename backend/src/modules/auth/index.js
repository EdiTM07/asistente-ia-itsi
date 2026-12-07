import { createAuthService } from './auth.service.js';
import { createAuthController } from './auth.controller.js';
import { createAuthRouter } from './auth.routes.js';

/**
 * Public factory for the `auth` module.
 * @param {{
 *   identityProvider: import('../../core/ports/identity-provider.port.js').IdentityProvider,
 *   usersService: ReturnType<import('../users/index.js').createUsersModule>['service'],
 *   auditService: { record: (entry: object) => Promise<void> },
 *   authGuard: import('express').RequestHandler,
 *   loginRateLimiter: ReturnType<import('../../shared/http/middlewares/rate-limiters.js').createLoginRateLimiter>,
 *   env: { accessCookieName: string, refreshCookieName: string, cookieSecure: boolean }
 * }} deps
 */
export function createAuthModule({
  identityProvider,
  usersService,
  auditService,
  authGuard,
  loginRateLimiter,
  env,
}) {
  const authService = createAuthService({ identityProvider, usersService, auditService });
  const authController = createAuthController({ authService, loginRateLimiter, env });
  const router = createAuthRouter({ authController, authGuard });

  return { router, service: authService };
}
