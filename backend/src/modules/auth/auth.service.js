import { UnauthenticatedError } from '../../core/errors/index.js';

/**
 * Creates the authentication service mediating Supabase Auth and `itsi.profiles`.
 * @param {{
 *   identityProvider: import('../../core/ports/identity-provider.port.js').IdentityProvider,
 *   usersService: {
 *     getProfileById: (id: string) => Promise<{ id: string, email: string, fullName: string, role: string, isActive: boolean, lastLoginAt: string | null } | null>,
 *     touchLastLogin: (id: string) => Promise<void>
 *   },
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createAuthService({ identityProvider, usersService, auditService }) {
  return {
    /**
     * Authenticates a staff/admin user, ensures their profile is active, and updates last_login_at.
     * @param {{ email: string, password: string }} input
     * @returns {Promise<{ tokens: { accessToken: string, refreshToken: string }, user: { id: string, email: string, fullName: string, role: string } }>}
     */
    async login({ email, password }) {
      const normalizedEmail = email.trim().toLowerCase();
      const session = await identityProvider.signIn(normalizedEmail, password);

      const profile = await usersService.getProfileById(session.userId);
      if (!profile || !profile.isActive) {
        await identityProvider.signOut(session.accessToken);
        throw new UnauthenticatedError('Su cuenta no tiene acceso activo al sistema.');
      }

      await usersService.touchLastLogin(profile.id);
      await auditService.record({
        userId: profile.id,
        action: 'auth.login',
        entity: 'profiles',
        entityId: profile.id,
      });

      return {
        tokens: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
        },
        user: {
          id: profile.id,
          email: profile.email || normalizedEmail,
          fullName: profile.fullName,
          role: profile.role,
        },
      };
    },

    /**
     * Refreshes an expired access token using a valid refresh token and active profile check.
     * @param {string | undefined} refreshToken
     * @returns {Promise<{ accessToken: string, refreshToken: string }>}
     */
    async refresh(refreshToken) {
      if (!refreshToken) {
        throw new UnauthenticatedError('No existe una sesión activa para renovar.');
      }

      const refreshed = await identityProvider.refresh(refreshToken);
      const profile = await usersService.getProfileById(refreshed.userId);
      if (!profile || !profile.isActive) {
        await identityProvider.signOut(refreshed.accessToken);
        throw new UnauthenticatedError('Su cuenta se encuentra desactivada.');
      }

      return {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
      };
    },

    /**
     * Revokes the current session in the identity provider and records logout in audit log.
     * @param {string | undefined} accessToken
     * @returns {Promise<void>}
     */
    async logout(accessToken) {
      let userId = null;
      if (accessToken) {
        try {
          const identity = await identityProvider.verify(accessToken);
          userId = identity.userId;
        } catch {
          userId = null;
        }
        await identityProvider.signOut(accessToken);
      }

      if (userId) {
        await auditService.record({
          userId,
          action: 'auth.logout',
          entity: 'profiles',
          entityId: userId,
        });
      }
    },

    /**
     * Returns the current authenticated user's profile details.
     * @param {string} userId
     * @returns {Promise<{ id: string, email: string, fullName: string, role: string, lastLoginAt: string | null }>}
     */
    async getMe(userId) {
      const profile = await usersService.getProfileById(userId);
      if (!profile || !profile.isActive) {
        throw new UnauthenticatedError('Su cuenta no se encuentra activa.');
      }
      return {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        lastLoginAt: profile.lastLoginAt,
      };
    },
  };
}
