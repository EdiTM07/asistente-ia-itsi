import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads local Supabase environment variables for integration tests from process.env
 * or the gitignored root `.env` file (converting `host.docker.internal` to `127.0.0.1`).
 * Never hardcodes Supabase keys inside tracked repository files.
 * @returns {{ supabaseUrl: string, publishableKey: string, secretKey: string, databaseUrl: string }}
 */
export function loadLocalSupabaseTestEnv() {
  /** @type {Record<string, string>} */
  const parsed = {};
  const rootEnvPath = path.resolve(import.meta.dirname, '../../../.env');

  if (fs.existsSync(rootEnvPath)) {
    const content = fs.readFileSync(rootEnvPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) {
        continue;
      }
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) {
        continue;
      }
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim();
      parsed[key] = val;
    }
  }

  const normalizeHost = (val) => val.replace(/host\.docker\.internal/g, '127.0.0.1');

  const supabaseUrl = normalizeHost(
    process.env.TEST_SUPABASE_URL || parsed.SUPABASE_URL || 'http://127.0.0.1:54321',
  );
  const publishableKey =
    process.env.TEST_SUPABASE_PUBLISHABLE_KEY || parsed.SUPABASE_PUBLISHABLE_KEY || '';
  const secretKey = process.env.TEST_SUPABASE_SECRET_KEY || parsed.SUPABASE_SECRET_KEY || '';
  const databaseUrl = normalizeHost(
    process.env.TEST_DATABASE_URL ||
      parsed.DATABASE_URL ||
      'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  );

  return { supabaseUrl, publishableKey, secretKey, databaseUrl };
}
