import express from 'express';
import pg from 'pg';

const { Pool } = pg;

const port = Number(process.env.PORT || 3000);
const databaseUrl = process.env.DATABASE_URL;
const poolMax = Number(process.env.DB_POOL_MAX || 5);

const pool = new Pool({
  connectionString: databaseUrl,
  max: poolMax,
});

const app = express();

app.get('/api/v1/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', db: 'ok' });
  } catch (err) {
    process.stderr.write(
      `${JSON.stringify({ level: 'error', msg: 'healthcheck_db_failed', error: err.message })}\n`,
    );
    res.status(503).json({ status: 'error', db: 'error' });
  }
});

const server = app.listen(port, '0.0.0.0', () => {
  process.stdout.write(`${JSON.stringify({ level: 'info', msg: 'backend_listening', port })}\n`);
});

async function shutdown(signal) {
  process.stdout.write(
    `${JSON.stringify({ level: 'info', msg: 'backend_shutting_down', signal })}\n`,
  );
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
