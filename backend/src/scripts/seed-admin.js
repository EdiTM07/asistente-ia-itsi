import { loadEnv } from '../config/env.js';
import { createDbPool } from '../infrastructure/db/pool.js';
import { createSupabaseClients } from '../infrastructure/supabase/supabase-admin.client.js';
import { createSupabaseIdentityAdapter } from '../infrastructure/supabase/supabase-identity.adapter.js';
import { createLogger } from '../infrastructure/logger/logger.js';

/**
 * Idempotently creates the first admin user in Supabase Auth and `itsi.profiles`.
 * Reads `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and optional `SEED_ADMIN_NAME`.
 * @param {Record<string, string | undefined>} [rawEnv=process.env]
 * @returns {Promise<{ userId: string, email: string, created: boolean }>}
 */
export async function seedAdmin(rawEnv = process.env) {
  const env = loadEnv(rawEnv);
  const email = (rawEnv.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = rawEnv.SEED_ADMIN_PASSWORD || '';
  const fullName = (rawEnv.SEED_ADMIN_NAME || 'Administrador ITSI').trim();

  if (!email || !email.includes('@')) {
    throw new Error('SEED_ADMIN_EMAIL es obligatorio y debe ser un correo válido.');
  }
  if (password.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres.');
  }

  const logger = createLogger({ level: env.logLevel, nodeEnv: env.nodeEnv });
  const db = createDbPool({ databaseUrl: env.databaseUrl, max: 2, logger });

  try {
    const existingAuth = await db.query(
      `SELECT id FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
      [email],
    );

    let userId;
    let created = false;

    if (existingAuth.rowCount > 0) {
      userId = existingAuth.rows[0].id;
    } else {
      const supabase = createSupabaseClients({
        supabaseUrl: env.supabaseUrl,
        supabasePublishableKey: env.supabasePublishableKey,
        supabaseSecretKey: env.supabaseSecretKey,
      });
      const identity = createSupabaseIdentityAdapter({
        adminClient: supabase.admin,
        authClient: supabase.auth,
        logger,
      });
      const result = await identity.createUser({ email, password, fullName });
      userId = result.userId;
      created = true;
    }

    await db.query(
      `INSERT INTO itsi.profiles (id, full_name, role, is_active)
       VALUES ($1, $2, 'admin', true)
       ON CONFLICT (id) DO UPDATE
       SET full_name = EXCLUDED.full_name, role = 'admin', is_active = true`,
      [userId, fullName],
    );

    return { userId, email, created };
  } finally {
    await db.end();
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectRun) {
  seedAdmin()
    .then(({ userId, email, created }) => {
      const status = created ? 'created' : 'verified/updated';
      process.stdout.write(`Admin user ${status}: ${email} (${userId})\n`);
    })
    .catch((err) => {
      process.stderr.write(`seed-admin failed: ${err.message}\n`);
      process.exit(1);
    });
}
