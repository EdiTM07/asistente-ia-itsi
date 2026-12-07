import { createLogger } from './infrastructure/logger/logger.js';
import { createDbPool } from './infrastructure/db/pool.js';
import { createSystemModule } from './modules/system/index.js';

/**
 * Single composition root: wires infrastructure, repositories, services, and module routers.
 * @param {{ env: import('./config/env.js').AppEnv, db?: import('pg').Pool, logger?: import('pino').Logger }} deps
 */
export function createContainer({ env, db, logger }) {
  const resolvedLogger =
    logger ||
    createLogger({
      level: env.logLevel,
      nodeEnv: env.nodeEnv,
    });

  const resolvedDb =
    db ||
    createDbPool({
      databaseUrl: env.databaseUrl,
      max: env.dbPoolMax,
      logger: resolvedLogger,
    });

  const systemModule = createSystemModule({
    db: resolvedDb,
    storageBucket: env.storageBucket,
  });

  return {
    env,
    logger: resolvedLogger,
    db: resolvedDb,
    modules: {
      system: systemModule,
    },
    async close() {
      await resolvedDb.end();
    },
  };
}
