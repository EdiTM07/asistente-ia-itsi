import pg from 'pg';
import { DB_SEARCH_PATH } from '../../config/constants.js';
import { UpstreamError } from '../../core/errors/index.js';

const { Pool } = pg;

/**
 * Creates a PostgreSQL connection pool configured with a small max size
 * and explicit search_path (`itsi, extensions, public`) on every connection.
 * @param {{ databaseUrl: string, max?: number, logger?: import('pino').Logger }} options
 * @returns {import('pg').Pool}
 */
export function createDbPool({ databaseUrl, max = 5, logger }) {
  const pool = new Pool({
    connectionString: databaseUrl,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    options: `-c search_path=${DB_SEARCH_PATH.replace(/\s+/g, '')}`,
  });

  pool.on('error', (err) => {
    if (logger) {
      logger.error({ err }, 'Unexpected error on idle PostgreSQL client');
    }
  });

  return pool;
}

/**
 * Verifies database connectivity during startup.
 * @param {import('pg').Pool} pool
 * @returns {Promise<void>}
 */
export async function verifyDbConnection(pool) {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    throw new UpstreamError('No se pudo conectar con la base de datos al iniciar.', err);
  }
}
