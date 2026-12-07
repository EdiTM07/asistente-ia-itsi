import { NotFoundError, ValidationError } from '../../core/errors/index.js';

/**
 * Creates the users service managing profiles in `itsi.profiles` and accounts in `IdentityProvider`.
 * @param {{
 *   userRepository: ReturnType<import('./user.repository.js').createUserRepository>,
 *   identityProvider: import('../../core/ports/identity-provider.port.js').IdentityProvider,
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createUserService({ userRepository, identityProvider, auditService }) {
  return {
    /**
     * Lists all staff/admin user profiles.
     * @returns {Promise<import('./user.mapper.js').UserProfile[]>}
     */
    async listUsers() {
      return userRepository.findAll();
    },

    /**
     * Looks up a user profile by ID.
     * @param {string} id
     * @returns {Promise<import('./user.mapper.js').UserProfile | null>}
     */
    async getProfileById(id) {
      return userRepository.findById(id);
    },

    /**
     * Updates the user's last login timestamp.
     * @param {string} id
     * @returns {Promise<void>}
     */
    async touchLastLogin(id) {
      await userRepository.touchLastLogin(id);
    },

    /**
     * Creates a new user in Supabase Auth and its corresponding profile in `itsi.profiles`.
     * Rolls back the Auth user if creating the profile fails.
     * @param {{ email: string, password: string, fullName: string, role: 'admin'|'staff' }} input
     * @param {string} actorId
     * @returns {Promise<import('./user.mapper.js').UserProfile>}
     */
    async createUser({ email, password, fullName, role }, actorId) {
      const normalizedEmail = email.trim().toLowerCase();
      const { userId } = await identityProvider.createUser({
        email: normalizedEmail,
        password,
        fullName,
      });

      let profile;
      try {
        profile = await userRepository.create({
          id: userId,
          fullName,
          role,
          isActive: true,
        });
      } catch (err) {
        await identityProvider.deleteUser(userId);
        throw err;
      }

      await auditService.record({
        userId: actorId,
        action: 'user.create',
        entity: 'profiles',
        entityId: userId,
        detail: { role },
      });

      return profile;
    },

    /**
     * Updates user profile fields, active status, and/or resets password via `IdentityProvider`.
     * @param {string} targetUserId
     * @param {{ fullName?: string, role?: 'admin'|'staff', isActive?: boolean, password?: string }} input
     * @param {string} actorId
     * @returns {Promise<import('./user.mapper.js').UserProfile>}
     */
    async updateUser(targetUserId, input, actorId) {
      const existing = await userRepository.findById(targetUserId);
      if (!existing) {
        throw new NotFoundError('El usuario especificado no existe.');
      }

      if (targetUserId === actorId && input.isActive === false) {
        throw new ValidationError('No puede desactivar su propia cuenta de administrador.', [
          { field: 'isActive', issue: 'No puede desactivar su propia cuenta' },
        ]);
      }

      const authChanges = {};
      if (input.password !== undefined) {
        authChanges.password = input.password;
      }
      if (input.isActive !== undefined && input.isActive !== existing.isActive) {
        authChanges.disabled = !input.isActive;
      }

      if (Object.keys(authChanges).length > 0) {
        await identityProvider.updateUser(targetUserId, authChanges);
      }

      const updated = await userRepository.update(targetUserId, {
        fullName: input.fullName,
        role: input.role,
        isActive: input.isActive,
      });

      await auditService.record({
        userId: actorId,
        action: 'user.update',
        entity: 'profiles',
        entityId: targetUserId,
        detail: {
          changedRole: input.role !== undefined,
          changedActive: input.isActive !== undefined ? input.isActive : undefined,
          passwordReset: input.password !== undefined,
        },
      });

      return updated;
    },
  };
}
