import { loadEnv } from '../config/env.js';
import { createDbPool } from '../infrastructure/db/pool.js';
import { createLogger } from '../infrastructure/logger/logger.js';

const DEFAULT_RETENTION_DAYS = 90;

/**
 * Purges old chat messages beyond `retention_days_messages` (from `itsi.app_settings`),
 * removes orphaned conversations, and anonymizes contact data on closed tickets past the retention window.
 * @param {{ db: import('pg').Pool, retentionDays?: number, dryRun?: boolean }} params
 * @returns {Promise<{ retentionDays: number, dryRun: boolean, deletedMessages: number, deletedConversations: number, anonymizedTickets: number }>}
 */
export async function purgeOldData({ db, retentionDays, dryRun = false }) {
  let days = retentionDays;
  if (days === undefined || days === null) {
    const settingRes = await db.query(
      `SELECT value FROM itsi.app_settings WHERE key = 'retention_days_messages' LIMIT 1`,
    );
    days = Number(settingRes.rows[0]?.value ?? DEFAULT_RETENTION_DAYS);
  }
  days = Math.max(1, Math.floor(Number(days) || DEFAULT_RETENTION_DAYS));

  if (dryRun) {
    const [msgCount, ticketCount] = await Promise.all([
      db.query(
        `SELECT COUNT(*)::int AS total FROM itsi.messages WHERE created_at < now() - ($1::int || ' days')::interval`,
        [days],
      ),
      db.query(
        `SELECT COUNT(*)::int AS total
         FROM itsi.tickets
         WHERE status = 'cerrado'
           AND closed_at IS NOT NULL
           AND closed_at < now() - ($1::int || ' days')::interval
           AND (contact_name IS NOT NULL OR contact_info IS NOT NULL)`,
        [days],
      ),
    ]);
    return {
      retentionDays: days,
      dryRun: true,
      deletedMessages: Number(msgCount.rows[0].total),
      deletedConversations: 0,
      anonymizedTickets: Number(ticketCount.rows[0].total),
    };
  }

  const deletedMsgRes = await db.query(
    `DELETE FROM itsi.messages WHERE created_at < now() - ($1::int || ' days')::interval`,
    [days],
  );

  const deletedConvRes = await db.query(
    `DELETE FROM itsi.conversations c
     WHERE NOT EXISTS (SELECT 1 FROM itsi.messages m WHERE m.conversation_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM itsi.tickets t WHERE t.conversation_id = c.id)
       AND c.created_at < now() - ($1::int || ' days')::interval`,
    [days],
  );

  const anonTicketsRes = await db.query(
    `UPDATE itsi.tickets
     SET contact_name = NULL,
         contact_info = NULL,
         updated_at = now()
     WHERE status = 'cerrado'
       AND closed_at IS NOT NULL
       AND closed_at < now() - ($1::int || ' days')::interval
       AND (contact_name IS NOT NULL OR contact_info IS NOT NULL)`,
    [days],
  );

  return {
    retentionDays: days,
    dryRun: false,
    deletedMessages: deletedMsgRes.rowCount,
    deletedConversations: deletedConvRes.rowCount,
    anonymizedTickets: anonTicketsRes.rowCount,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectRun) {
  const dryRun = process.argv.includes('--dry-run');
  const env = loadEnv(process.env);
  const logger = createLogger({ level: env.logLevel, nodeEnv: env.nodeEnv });
  const db = createDbPool({ databaseUrl: env.databaseUrl, max: 2, logger });

  purgeOldData({ db, dryRun })
    .then((summary) => {
      process.stdout.write(`${JSON.stringify(summary)}\n`);
    })
    .catch((err) => {
      process.stderr.write(`purge-old-data failed: ${err.message}\n`);
      process.exit(1);
    })
    .finally(() => db.end());
}
