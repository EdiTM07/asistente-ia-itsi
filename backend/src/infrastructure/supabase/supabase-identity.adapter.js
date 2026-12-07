import { createHash } from 'node:crypto';
import { ConflictError, UnauthenticatedError, UpstreamError } from '../../core/errors/index.js';

const VERIFY_CACHE_TTL_MS = 30_000;
const PERMANENT_BAN_DURATION = '876000h';

/**
 * Hashes a JWT token for safe use as a short-lived cache key.
 * @param {string} token
 * @returns {string}
 */
function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Creates the Supabase Auth adapter implementing the `IdentityProvider` port.
 * @param {{ adminClient: import('@supabase/supabase-js').SupabaseClient, authClient: import('@supabase/supabase-js').SupabaseClient, logger?: import('pino').Logger, verifyCacheTtlMs?: number }} deps
 * @returns {import('../../core/ports/identity-provider.port.js').IdentityProvider}
 */
export function createSupabaseIdentityAdapter({
  adminClient,
  authClient,
  logger,
  verifyCacheTtlMs = VERIFY_CACHE_TTL_MS,
}) {
  /** @type {Map<string, { userId: string, email: string, expiresAt: number }>} */
  const verifyCache = new Map();

  function invalidateUserCache(userId) {
    for (const [key, entry] of verifyCache.entries()) {
      if (entry.userId === userId) {
        verifyCache.delete(key);
      }
    }
  }

  return {
    async signIn(email, password) {
      const { data, error } = await authClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.status && error.status >= 500) {
          throw new UpstreamError('El servicio de autenticación no está disponible.', error);
        }
        throw new UnauthenticatedError('Credenciales inválidas o cuenta desactivada.');
      }

      if (!data.session || !data.user) {
        throw new UnauthenticatedError('No se pudo iniciar sesión con las credenciales enviadas.');
      }

      return {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        userId: data.user.id,
      };
    },

    async refresh(refreshToken) {
      const { data, error } = await authClient.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data.session || !data.user) {
        throw new UnauthenticatedError('La sesión ha expirado. Inicie sesión nuevamente.');
      }

      return {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        userId: data.user.id,
      };
    },

    async verify(accessToken) {
      if (!accessToken) {
        throw new UnauthenticatedError('Token de sesión ausente.');
      }

      const key = hashToken(accessToken);
      const cached = verifyCache.get(key);
      if (cached && cached.expiresAt > Date.now()) {
        return { userId: cached.userId, email: cached.email };
      }

      const { data, error } = await adminClient.auth.getUser(accessToken);
      if (error || !data.user) {
        verifyCache.delete(key);
        throw new UnauthenticatedError('Sesión inválida o expirada.');
      }

      const result = {
        userId: data.user.id,
        email: data.user.email || '',
      };

      if (verifyCacheTtlMs > 0) {
        verifyCache.set(key, {
          ...result,
          expiresAt: Date.now() + verifyCacheTtlMs,
        });
      }

      return result;
    },

    async createUser({ email, password, fullName }) {
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('already') || msg.includes('registered') || error.status === 422) {
          throw new ConflictError('Ya existe una cuenta registrada con ese correo electrónico.');
        }
        throw new UpstreamError(
          'No se pudo crear el usuario en el servicio de autenticación.',
          error,
        );
      }

      return { userId: data.user.id };
    },

    async updateUser(userId, { password, disabled }) {
      /** @type {Record<string, unknown>} */
      const attrs = {};
      if (password !== undefined) {
        attrs.password = password;
      }
      if (disabled !== undefined) {
        attrs.ban_duration = disabled ? PERMANENT_BAN_DURATION : 'none';
      }

      if (Object.keys(attrs).length === 0) {
        return;
      }

      const { error } = await adminClient.auth.admin.updateUserById(userId, attrs);
      if (error) {
        throw new UpstreamError(
          'No se pudo actualizar el usuario en el servicio de autenticación.',
          error,
        );
      }

      invalidateUserCache(userId);
    },

    async deleteUser(userId) {
      const { error } = await adminClient.auth.admin.deleteUser(userId);
      if (error && logger) {
        logger.warn({ userId, err: error }, 'Failed to delete auth user during rollback');
      }
      invalidateUserCache(userId);
    },

    async signOut(accessToken) {
      if (!accessToken) {
        return;
      }
      verifyCache.delete(hashToken(accessToken));
      try {
        await adminClient.auth.admin.signOut(accessToken, 'local');
      } catch (err) {
        if (logger) {
          logger.warn({ err }, 'Sign-out revocation failed (session may already be expired)');
        }
      }
    },
  };
}
