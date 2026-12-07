import { describe, it, expect, vi } from 'vitest';
import { createUserService } from '../../../src/modules/users/user.service.js';
import { NotFoundError, ValidationError } from '../../../src/core/errors/index.js';

describe('users.service', () => {
  it('rolls back auth user when profile creation fails', async () => {
    const userRepository = {
      create: vi.fn().mockRejectedValue(new Error('db insert failed')),
    };
    const identityProvider = {
      createUser: vi.fn().mockResolvedValue({ userId: 'new-id' }),
      deleteUser: vi.fn().mockResolvedValue(undefined),
    };
    const auditService = { record: vi.fn() };

    const service = createUserService({ userRepository, identityProvider, auditService });

    await expect(
      service.createUser(
        {
          email: 'staff@itsi.edu.ec',
          password: 'Password123!',
          fullName: 'Staff User',
          role: 'staff',
        },
        'admin-id',
      ),
    ).rejects.toThrow('db insert failed');

    expect(identityProvider.deleteUser).toHaveBeenCalledWith('new-id');
  });

  it('prevents an admin from deactivating their own account', async () => {
    const userRepository = {
      findById: vi.fn().mockResolvedValue({
        id: 'admin-id',
        email: 'admin@itsi.edu.ec',
        fullName: 'Admin',
        role: 'admin',
        isActive: true,
      }),
    };
    const identityProvider = { updateUser: vi.fn() };
    const auditService = { record: vi.fn() };

    const service = createUserService({ userRepository, identityProvider, auditService });

    await expect(
      service.updateUser('admin-id', { isActive: false }, 'admin-id'),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(identityProvider.updateUser).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when updating a non-existent user', async () => {
    const userRepository = {
      findById: vi.fn().mockResolvedValue(null),
    };
    const identityProvider = { updateUser: vi.fn() };
    const auditService = { record: vi.fn() };

    const service = createUserService({ userRepository, identityProvider, auditService });

    await expect(
      service.updateUser('missing-id', { fullName: 'Test' }, 'admin-id'),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
