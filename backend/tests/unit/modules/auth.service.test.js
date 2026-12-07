import { describe, it, expect, vi } from 'vitest';
import { createAuthService } from '../../../src/modules/auth/auth.service.js';
import { UnauthenticatedError } from '../../../src/core/errors/index.js';

describe('auth.service', () => {
  it('logs in active user, touches last_login_at, and records audit', async () => {
    const identityProvider = {
      signIn: vi.fn().mockResolvedValue({
        accessToken: 'at-1',
        refreshToken: 'rt-1',
        userId: 'u-1',
      }),
      signOut: vi.fn(),
    };
    const usersService = {
      getProfileById: vi.fn().mockResolvedValue({
        id: 'u-1',
        email: 'admin@itsi.edu.ec',
        fullName: 'Admin ITSI',
        role: 'admin',
        isActive: true,
        lastLoginAt: null,
      }),
      touchLastLogin: vi.fn().mockResolvedValue(undefined),
    };
    const auditService = { record: vi.fn().mockResolvedValue(undefined) };

    const service = createAuthService({ identityProvider, usersService, auditService });
    const result = await service.login({ email: 'ADMIN@itsi.edu.ec', password: 'secret' });

    expect(result.tokens).toEqual({ accessToken: 'at-1', refreshToken: 'rt-1' });
    expect(result.user).toEqual({
      id: 'u-1',
      email: 'admin@itsi.edu.ec',
      fullName: 'Admin ITSI',
      role: 'admin',
    });
    expect(usersService.touchLastLogin).toHaveBeenCalledWith('u-1');
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'auth.login', userId: 'u-1' }),
    );
  });

  it('rejects inactive user and signs out the session', async () => {
    const identityProvider = {
      signIn: vi.fn().mockResolvedValue({
        accessToken: 'at-2',
        refreshToken: 'rt-2',
        userId: 'u-2',
      }),
      signOut: vi.fn().mockResolvedValue(undefined),
    };
    const usersService = {
      getProfileById: vi.fn().mockResolvedValue({
        id: 'u-2',
        email: 'inactive@itsi.edu.ec',
        fullName: 'Inactive',
        role: 'staff',
        isActive: false,
      }),
      touchLastLogin: vi.fn(),
    };
    const auditService = { record: vi.fn() };

    const service = createAuthService({ identityProvider, usersService, auditService });

    await expect(
      service.login({ email: 'inactive@itsi.edu.ec', password: 'secret' }),
    ).rejects.toBeInstanceOf(UnauthenticatedError);
    expect(identityProvider.signOut).toHaveBeenCalledWith('at-2');
    expect(usersService.touchLastLogin).not.toHaveBeenCalled();
  });
});
