import { sendOk } from '../../shared/http/responses.js';
import { clearAuthCookies, setAuthCookies } from '../../shared/http/cookies.js';

/**
 * Creates HTTP handlers for authentication routes (`/auth/*`).
 * @param {{
 *   authService: ReturnType<import('./auth.service.js').createAuthService>,
 *   loginRateLimiter: ReturnType<import('../../shared/http/middlewares/rate-limiters.js').createLoginRateLimiter>,
 *   env: { accessCookieName: string, refreshCookieName: string, cookieSecure: boolean }
 * }} deps
 */
export function createAuthController({ authService, loginRateLimiter, env }) {
  return {
    async login(req, res, next) {
      const { email, password } = req.validated.body;
      const clientIp = req.ip || 'unknown';

      try {
        loginRateLimiter.assertAllowed(clientIp, email);
        const { tokens, user } = await authService.login({ email, password });
        loginRateLimiter.recordSuccess(clientIp, email);
        setAuthCookies(res, tokens, env);
        return sendOk(res, { user });
      } catch (err) {
        if (err.code === 'UNAUTHENTICATED') {
          loginRateLimiter.recordFailure(clientIp, email);
        }
        return next(err);
      }
    },

    async refresh(req, res, next) {
      try {
        const refreshToken = req.cookies?.[env.refreshCookieName];
        const tokens = await authService.refresh(refreshToken);
        setAuthCookies(res, tokens, env);
        return sendOk(res, { ok: true });
      } catch (err) {
        clearAuthCookies(res, env);
        return next(err);
      }
    },

    async logout(req, res, next) {
      try {
        const accessToken = req.cookies?.[env.accessCookieName];
        await authService.logout(accessToken);
        clearAuthCookies(res, env);
        return sendOk(res, { ok: true });
      } catch (err) {
        clearAuthCookies(res, env);
        return next(err);
      }
    },

    async getMe(req, res, next) {
      try {
        const user = await authService.getMe(req.user.id);
        return sendOk(res, { user });
      } catch (err) {
        return next(err);
      }
    },
  };
}
