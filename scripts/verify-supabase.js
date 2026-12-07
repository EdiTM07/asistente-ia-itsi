import pg from 'pg';

const { Client } = pg;

const EXPECTED_TABLES = [
  'profiles',
  'documents',
  'chunks',
  'key_facts',
  'conversations',
  'messages',
  'ticket_sequences',
  'tickets',
  'app_settings',
  'suggested_questions',
  'ingestion_batches',
  'ingestion_items',
  'audit_log',
];

const EXPECTED_DIMS = 768;
const EXPECTED_BUCKET = 'documentos-originales';
const DEFAULT_LOCAL_DB_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

/**
 * Builds a normalized 768-dimension unit vector formatted for pgvector.
 * @returns {string}
 */
function buildSyntheticVector() {
  const values = new Array(EXPECTED_DIMS).fill(0);
  values[0] = 1;
  return `[${values.join(',')}]`;
}

/**
 * Asserts a condition and throws an explicit error if false.
 * @param {boolean} condition
 * @param {string} message
 */
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Verification failed: ${message}`);
  }
}

async function run() {
  const connectionString = process.env.DATABASE_URL || DEFAULT_LOCAL_DB_URL;
  const client = new Client({ connectionString });
  await client.connect();

  try {
    // 1. Verify pgvector extension
    const extRes = await client.query(
      `SELECT e.extname, n.nspname AS schema_name
       FROM pg_extension e
       JOIN pg_namespace n ON n.oid = e.extnamespace
       WHERE e.extname = 'vector'`,
    );
    assert(extRes.rowCount === 1, 'Extension "vector" is not installed.');
    process.stdout.write(
      `[OK] Extension vector active in schema "${extRes.rows[0].schema_name}".\n`,
    );

    // 2. Verify all 13 tables exist in schema itsi with RLS enabled and no policies
    const tablesRes = await client.query(
      `SELECT tablename, rowsecurity
       FROM pg_tables
       WHERE schemaname = 'itsi'
       ORDER BY tablename`,
    );
    const tableMap = new Map(tablesRes.rows.map((r) => [r.tablename, r.rowsecurity]));
    for (const table of EXPECTED_TABLES) {
      assert(tableMap.has(table), `Missing table itsi.${table}.`);
      assert(tableMap.get(table) === true, `RLS is NOT enabled on itsi.${table}.`);
    }

    const policiesRes = await client.query(
      `SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'itsi'`,
    );
    assert(
      policiesRes.rowCount === 0,
      `Expected 0 RLS policies in schema itsi, found ${policiesRes.rowCount}.`,
    );
    process.stdout.write(
      `[OK] All ${EXPECTED_TABLES.length} tables exist in schema "itsi" with RLS enabled and 0 policies.\n`,
    );

    // 3. Verify 768-dim vector insertion and itsi.match_chunks inside a rolled-back transaction
    const vectorLiteral = buildSyntheticVector();
    await client.query('BEGIN');
    try {
      const docRes = await client.query(
        `INSERT INTO itsi.documents (doc_code, title, doc_type, version, status, file_hash, is_sample)
         VALUES ('VERIFY-001', 'Documento de verificación', 'instructivo', '1.0', 'vigente', 'verify-hash', true)
         RETURNING id`,
      );
      const docId = docRes.rows[0].id;

      const chunkRes = await client.query(
        `INSERT INTO itsi.chunks (document_id, section, position, content, tokens, embedding, embed_model)
         VALUES ($1, 'Sección de prueba', 1, 'Contenido sintético de verificación.', 10, $2::extensions.vector(768), 'synthetic')
         RETURNING id, extensions.vector_dims(embedding) AS dims`,
        [docId, vectorLiteral],
      );
      const { id: chunkId, dims } = chunkRes.rows[0];
      assert(dims === EXPECTED_DIMS, `Expected vector_dims=${EXPECTED_DIMS}, got ${dims}.`);

      const matchRes = await client.query(
        `SELECT id, doc_code, similarity
         FROM itsi.match_chunks($1::extensions.vector(768), 4, 0.55)`,
        [vectorLiteral],
      );
      const matched = matchRes.rows.find((row) => row.id === chunkId);
      assert(Boolean(matched), 'itsi.match_chunks did not return the synthetic chunk.');
      assert(matched.similarity >= 0.99, `Expected similarity >= 0.99, got ${matched.similarity}.`);
      process.stdout.write(
        `[OK] Synthetic chunk vector_dims=${dims} and itsi.match_chunks returned similarity=${matched.similarity.toFixed(4)}.\n`,
      );
    } finally {
      await client.query('ROLLBACK');
    }

    // 4. Verify anon and authenticated CANNOT read any table in schema itsi
    for (const role of ['anon', 'authenticated']) {
      for (const table of EXPECTED_TABLES) {
        await client.query('BEGIN');
        try {
          await client.query(`SET LOCAL ROLE ${role}`);
          let denied = false;
          try {
            await client.query(`SELECT 1 FROM itsi.${table} LIMIT 1`);
          } catch (err) {
            if (err.code === '42501') {
              denied = true;
            } else {
              throw err;
            }
          }
          assert(denied, `Role "${role}" was NOT denied access to itsi.${table}!`);
        } finally {
          await client.query('ROLLBACK');
        }
      }
      process.stdout.write(
        `[OK] Role "${role}" denied on all ${EXPECTED_TABLES.length} tables in schema "itsi".\n`,
      );
    }

    // 5. Verify private Storage bucket exists
    const bucketRes = await client.query(
      `SELECT id, name, public, file_size_limit
       FROM storage.buckets
       WHERE id = $1`,
      [EXPECTED_BUCKET],
    );
    assert(bucketRes.rowCount === 1, `Storage bucket "${EXPECTED_BUCKET}" does not exist.`);
    const bucket = bucketRes.rows[0];
    assert(bucket.public === false, `Storage bucket "${EXPECTED_BUCKET}" must be private.`);
    process.stdout.write(
      `[OK] Storage bucket "${bucket.id}" exists and is private (file_size_limit=${bucket.file_size_limit}).\n`,
    );

    process.stdout.write('\nAll Supabase Phase 1 verification checks passed.\n');
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
});
