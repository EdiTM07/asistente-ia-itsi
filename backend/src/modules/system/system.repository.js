import { DB_SCHEMA, ITSI_TABLES } from '../../config/constants.js';

/**
 * Creates the system repository for database health and schema verification queries.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createSystemRepository({ db }) {
  return {
    /**
     * Executes a lightweight `SELECT 1` to verify database connectivity.
     * @returns {Promise<boolean>}
     */
    async ping() {
      const result = await db.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    /**
     * Returns row counts for each whitelisted table in the `itsi` schema.
     * @returns {Promise<Record<string, number>>}
     */
    async getTableCounts() {
      /** @type {Record<string, number>} */
      const counts = {};
      for (const table of ITSI_TABLES) {
        const result = await db.query(`SELECT COUNT(*)::int AS total FROM ${DB_SCHEMA}.${table}`);
        counts[table] = result.rows[0]?.total ?? 0;
      }
      return counts;
    },

    /**
     * Checks whether the `vector` extension is installed and returns its schema.
     * @returns {Promise<{ active: boolean, schema: string | null }>}
     */
    async getVectorExtension() {
      const result = await db.query(
        `SELECT n.nspname AS schema_name
         FROM pg_extension e
         JOIN pg_namespace n ON n.oid = e.extnamespace
         WHERE e.extname = $1`,
        ['vector'],
      );
      if (result.rowCount === 0) {
        return { active: false, schema: null };
      }
      return { active: true, schema: result.rows[0].schema_name };
    },

    /**
     * Reads the vector dimension of a sample chunk if one exists.
     * @returns {Promise<number | null>}
     */
    async getSampleVectorDims() {
      const result = await db.query(
        `SELECT extensions.vector_dims(embedding) AS dims
         FROM ${DB_SCHEMA}.chunks
         LIMIT 1`,
      );
      return result.rows[0]?.dims ?? null;
    },

    /**
     * Checks whether the configured Supabase Storage bucket exists and whether it is private.
     * @param {string} bucketId
     * @returns {Promise<{ exists: boolean, isPrivate: boolean, fileSizeLimit: number | null }>}
     */
    async getStorageBucket(bucketId) {
      const result = await db.query(
        `SELECT id, public, file_size_limit
         FROM storage.buckets
         WHERE id = $1`,
        [bucketId],
      );
      if (result.rowCount === 0) {
        return { exists: false, isPrivate: false, fileSizeLimit: null };
      }
      const row = result.rows[0];
      return {
        exists: true,
        isPrivate: row.public === false,
        fileSizeLimit: row.file_size_limit ?? null,
      };
    },

    async findSampleDocumentIds() {
      const result = await db.query(`SELECT id FROM ${DB_SCHEMA}.documents WHERE is_sample = true`);
      return result.rows.map((r) => String(r.id));
    },

    async deleteSampleKeyFacts() {
      const result = await db.query(`DELETE FROM ${DB_SCHEMA}.key_facts WHERE is_sample = true`);
      return result.rowCount;
    },
  };
}
