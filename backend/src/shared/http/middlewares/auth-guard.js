import { UnauthenticatedError } from '../../../core/errors/index.js';
import { setAuthCookies, clearAuthCookies } from '../cookies.js';

/**
 * Creates the authentication guard middleware.
 * Verifies the httpOnly access token cookie (auto-refreshing once via refresh cookie if needed)
 * and enforces that the user has an active profile in `itsi.profiles`.
 * @param {{
 *   identityProvider: import('../../../core/ports/identity-provider.port.js').IdentityProvider,
 *   usersService: { getProfileById: (id: string) => Promise<{ id: string, email: string, fullName: string, role: string, isActive: boolean } | null> },
 *   env: { accessCookieName: string, refreshCookieName: string, cookieSecure: boolean }
 * }} deps
 * @returns {import('express').RequestHandler}
 */
export function createAuthGuard({ identityProvider, usersService, env }) {
  return async (req, res, next) => {
    try {
      const accessToken = req.cookies?.[env.accessCookieName];
      const refreshToken = req.cookies?.[env.refreshCookieName];

      let identity = null;

      if (accessToken) {
        try {
          identity = await identityProvider.verify(accessToken);
        } catch {
          identity = null;
        }
      }

      if (!identity && refreshToken) {
        try {
          const refreshed = await identityProvider.refresh(refreshToken);
          identity = await identityProvider.verify(refreshed.accessToken);
          setAuthCookies(res, refreshed, env);
        } catch {
          clearAuthCookies(res, env);
          throw new UnauthenticatedError('Su sesión ha expirado. Inicie sesión nuevamente.');
        }
      }

      if (!identity) {
        throw new UnauthenticatedError('Se requiere iniciar sesión para acceder a este recurso.');
      }

      const profile = await usersService.getProfileById(identity.userId);
      if (!profile || !profile.isActive) {
        clearAuthCookies(res, env);
        throw new UnauthenticatedError('Su cuenta se encuentra desactivada o sin acceso.');
      }

      req.user = {
        id: profile.id,
        email: profile.email || identity.email,
        fullName: profile.fullName,
        role: profile.role,
      };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
