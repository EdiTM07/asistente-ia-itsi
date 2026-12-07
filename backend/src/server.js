import { loadEnv } from './config/env.js';
import { verifyDbConnection } from './infrastructure/db/pool.js';
import { createContainer } from './container.js';
import { createApp } from './app.js';

/**
 * Bootstraps the HTTP server after validating env vars and verifying DB connectivity.
 * Fails fast with a clear error message if startup checks fail.
 */
async function start() {
  const env = loadEnv(process.env);
  const container = createContainer({ env });
  const { logger, db } = container;

  try {
    await verifyDbConnection(db);
  } catch (err) {
    logger.fatal({ err }, 'Startup aborted: unable to connect to PostgreSQL');
    await container.close();
    process.exit(1);
  }

  try {
    const recovered = await container.modules.bulkIngestion.service.recoverInterruptedBatches();
    if (recovered.length > 0) {
      logger.info({ batchIds: recovered }, 'Recovered interrupted bulk ingestion batches');
    }
  } catch (err) {
    logger.warn({ err }, 'Failed to check interrupted bulk ingestion batches on startup');
  }

  const app = createApp(container);
  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info({ port: env.port, nodeEnv: env.nodeEnv }, 'Backend server listening');
  });

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown started');

    server.close(async () => {
      try {
        await container.close();
        logger.info('Graceful shutdown complete');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error while closing resources during shutdown');
        process.exit(1);
      }
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  process.stderr.write(`Startup failed: ${err.message}\n`);
  process.exit(1);
});
