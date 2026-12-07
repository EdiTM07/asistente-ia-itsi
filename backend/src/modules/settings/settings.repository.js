/**
 * Creates the repository for `itsi.app_settings`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createSettingsRepository({ db }) {
  return {
    /**
     * Reads all key-value rows from `itsi.app_settings`.
     * @returns {Promise<Record<string, unknown>>}
     */
    async findAll() {
      const result = await db.query(`SELECT key, value FROM itsi.app_settings`);
      /** @type {Record<string, unknown>} */
      const settings = {};
      for (const row of result.rows) {
        settings[row.key] = row.value;
      }
      return settings;
    },

    /**
     * Inserts missing default keys without overwriting existing values.
     * @param {Record<string, unknown>} defaults
     * @returns {Promise<void>}
     */
    async seedMissingDefaults(defaults) {
      for (const [key, value] of Object.entries(defaults)) {
        await db.query(
          `INSERT INTO itsi.app_settings (key, value)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (key) DO NOTHING`,
          [key, JSON.stringify(value)],
        );
      }
    },

    /**
     * Upserts one or more setting entries with the actor's user ID.
     * @param {Record<string, unknown>} entries
     * @param {string | null} updatedBy
     * @returns {Promise<void>}
     */
    async upsertMany(entries, updatedBy) {
      for (const [key, value] of Object.entries(entries)) {
        await db.query(
          `INSERT INTO itsi.app_settings (key, value, updated_by, updated_at)
           VALUES ($1, $2::jsonb, $3, now())
           ON CONFLICT (key) DO UPDATE
           SET value = EXCLUDED.value,
               updated_by = EXCLUDED.updated_by,
               updated_at = now()`,
          [key, JSON.stringify(value), updatedBy],
        );
      }
    },
  };
}
