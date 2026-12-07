import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';

const localEnv = loadLocalSupabaseTestEnv();
const LOCAL_SUPABASE_URL = localEnv.supabaseUrl;
const LOCAL_PUBLISHABLE_KEY = localEnv.publishableKey;
const LOCAL_SECRET_KEY = localEnv.secretKey;
const LOCAL_DB_URL = localEnv.databaseUrl;

const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.test.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';
const STAFF_EMAIL = `staff.test.${RUN_ID}@itsi.edu.ec`;
const STAFF_PASSWORD = 'StaffPassword123!';
const STAFF_NEW_PASSWORD = 'StaffPassword456!';

describe('auth and users integration (local Supabase Auth + Postgres)', () => {
  let container;
  let app;
  const createdUserIds = [];

  const rawEnv = {
    NODE_ENV: 'test',
    PORT: '3000',
    APP_PUBLIC_URL: 'http://localhost:5173',
    CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
    SUPABASE_URL: LOCAL_SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: LOCAL_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: LOCAL_SECRET_KEY,
    DATABASE_URL: LOCAL_DB_URL,
    DB_POOL_MAX: '5',
    STORAGE_BUCKET: 'documentos-originales',
    COOKIE_SECURE: 'false',
    SEED_ADMIN_EMAIL: ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: ADMIN_PASSWORD,
    SEED_ADMIN_NAME: 'Admin Prueba',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    createdUserIds.push(seeded.userId);
    // Verify idempotency
    const seededAgain = await seedAdmin(rawEnv);
    expect(seededAgain.userId).toBe(seeded.userId);
    expect(seededAgain.created).toBe(false);

    const env = loadEnv(rawEnv);
    container = createContainer({ env });
    app = createApp(container);
  });

  afterAll(async () => {
    for (const userId of createdUserIds) {
      await container.identityProvider.deleteUser(userId);
    }
    await container.close();
  });

  it('has no public registration routes', async () => {
    const res1 = await request(app).post('/api/v1/auth/register').send({
      email: 'public@itsi.edu.ec',
      password: 'Password123!',
    });
    const res2 = await request(app).post('/api/v1/auth/signup').send({
      email: 'public@itsi.edu.ec',
      password: 'Password123!',
    });

    expect(res1.status).toBe(404);
    expect(res2.status).toBe(404);
  });

  it('logs in admin with httpOnly SameSite=Strict cookies, never exposes tokens in body, and supports full user lifecycle', async () => {
    const adminAgent = request.agent(app);

    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user).toMatchObject({
      email: ADMIN_EMAIL,
      role: 'admin',
      fullName: 'Admin Prueba',
    });
    expect(loginRes.body.accessToken).toBeUndefined();
    expect(loginRes.body.refreshToken).toBeUndefined();

    const setCookies = loginRes.headers['set-cookie'] || [];
    expect(
      setCookies.some(
        (c) => c.startsWith('itsi_at=') && c.includes('HttpOnly') && c.includes('SameSite=Strict'),
      ),
    ).toBe(true);
    expect(
      setCookies.some(
        (c) => c.startsWith('itsi_rt=') && c.includes('HttpOnly') && c.includes('SameSite=Strict'),
      ),
    ).toBe(true);

    // /auth/me works with cookie
    const meRes = await adminAgent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('admin');

    // /admin/system/verify works for admin
    const verifyRes = await adminAgent.get('/api/v1/admin/system/verify');
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.vectorExtension.active).toBe(true);

    // CSRF guard rejects state-changing admin request without X-Requested-With
    const csrfRes = await adminAgent.post('/api/v1/admin/users').send({
      email: STAFF_EMAIL,
      password: STAFF_PASSWORD,
      fullName: 'Personal Prueba',
      role: 'staff',
    });
    expect(csrfRes.status).toBe(403);
    expect(csrfRes.body.error.code).toBe('FORBIDDEN');

    // Create staff user with CSRF header
    const createStaffRes = await adminAgent
      .post('/api/v1/admin/users')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        email: STAFF_EMAIL,
        password: STAFF_PASSWORD,
        fullName: 'Personal Prueba',
        role: 'staff',
      });
    expect(createStaffRes.status).toBe(201);
    const staffId = createStaffRes.body.user.id;
    createdUserIds.push(staffId);

    // Staff logs in and can access /auth/me, but is forbidden from admin routes
    const staffAgent = request.agent(app);
    const staffLoginRes = await staffAgent.post('/api/v1/auth/login').send({
      email: STAFF_EMAIL,
      password: STAFF_PASSWORD,
    });
    expect(staffLoginRes.status).toBe(200);
    expect(staffLoginRes.body.user.role).toBe('staff');

    const staffUsersRes = await staffAgent.get('/api/v1/admin/users');
    expect(staffUsersRes.status).toBe(403);
    expect(staffUsersRes.body.error.code).toBe('FORBIDDEN');

    const staffVerifyRes = await staffAgent.get('/api/v1/admin/system/verify');
    expect(staffVerifyRes.status).toBe(403);

    // Admin deactivates staff -> staff immediately loses access
    const deactivateRes = await adminAgent
      .patch(`/api/v1/admin/users/${staffId}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.user.isActive).toBe(false);

    const staffMeAfterDisable = await staffAgent.get('/api/v1/auth/me');
    expect(staffMeAfterDisable.status).toBe(401);

    // Admin reactivates staff and resets password -> staff can log in with new password
    const resetRes = await adminAgent
      .patch(`/api/v1/admin/users/${staffId}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ isActive: true, password: STAFF_NEW_PASSWORD });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.user.isActive).toBe(true);

    const staffReloginRes = await staffAgent.post('/api/v1/auth/login').send({
      email: STAFF_EMAIL,
      password: STAFF_NEW_PASSWORD,
    });
    expect(staffReloginRes.status).toBe(200);

    // Admin logout clears cookies and revokes access
    const logoutRes = await adminAgent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const adminMeAfterLogout = await adminAgent.get('/api/v1/auth/me');
    expect(adminMeAfterLogout.status).toBe(401);
  });

  it('blocks login with 429 RATE_LIMITED after 5 failed attempts', async () => {
    const lockedEmail = `locked.${RUN_ID}@itsi.edu.ec`;

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: lockedEmail,
        password: 'WrongPassword123!',
      });
      expect(res.status).toBe(401);
    }

    const blockedRes = await request(app).post('/api/v1/auth/login').send({
      email: lockedEmail,
      password: 'WrongPassword123!',
    });
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.error.code).toBe('RATE_LIMITED');
  });
});
