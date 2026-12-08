import crypto from 'node:crypto';

const TZ = 'America/Guayaquil';

const DEMO_QUESTIONS = [
  { q: '¿Cuáles son los requisitos para matrícula ordinaria?', area: 'Secretaría', conf: 'alta' },
  { q: '¿Cuál es el valor del arancel de matrícula?', area: 'Financiero', conf: 'alta' },
  { q: '¿Cómo solicito un certificado de estudios?', area: 'Secretaría', conf: 'alta' },
  { q: '¿Qué fechas aplica la matrícula extraordinaria?', area: 'Secretaría', conf: 'media' },
  { q: '¿Dónde realizo el pago de derechos de grado?', area: 'Financiero', conf: 'alta' },
  { q: '¿Cómo tramito una beca socioeconómica?', area: 'Financiero', conf: 'media' },
  { q: '¿Cómo solicito cambio de carrera o jornada?', area: 'Secretaría', conf: 'media' },
  { q: '¿Puedo homologar materias de otro instituto?', area: 'Secretaría', conf: 'baja' },
  { q: '¿Cuál es el horario de atención de tesorería?', area: 'Financiero', conf: 'alta' },
  { q: '¿Ofrecen estacionamiento gratuito para estudiantes?', area: 'Otro', conf: 'baja' },
];

function buildAreaFilter(area, startIdx) {
  if (!area) {
    return { clause: '', params: [] };
  }
  return { clause: `AND m.suggested_area = $${startIdx}`, params: [area] };
}

/**
 * Parameterized SQL repository for aggregated report queries (America/Guayaquil, zero PII).
 * @param {{ db: import('pg').Pool }} deps
 */
export function createReportsRepository({ db }) {
  return {
    async hasDemoData() {
      const { rows } = await db.query(`
        SELECT (
          EXISTS (SELECT 1 FROM itsi.conversations WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM itsi.tickets WHERE is_demo = true)
        ) AS has_demo
      `);
      return Boolean(rows[0]?.has_demo);
    },

    async getExecutiveSummary({ from, to, area }) {
      const af = buildAreaFilter(area, 3);
      const tAreaClause = area ? 'AND suggested_area = $3' : '';
      const params = [from, to, ...af.params];

      const [msgRes, dailyRes, confRes, ticketRes] = await Promise.all([
        db.query(
          `SELECT
             COUNT(*)::int AS total_queries,
             COUNT(*) FILTER (WHERE cardinality(m.source_chunk_ids) > 0 AND NOT m.requires_human)::int AS answered_with_sources,
             COUNT(*) FILTER (WHERE m.requires_human)::int AS escalated_queries,
             COUNT(*) FILTER (WHERE m.rating = 1)::int AS helpful_count,
             COUNT(*) FILTER (WHERE m.rating IS NOT NULL)::int AS rated_count,
             COALESCE(AVG(m.response_ms), 0)::float AS avg_latency_ms
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}`,
          params,
        ),
        db.query(
          `SELECT
             TO_CHAR((m.created_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS day,
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE cardinality(m.source_chunk_ids) > 0 AND NOT m.requires_human)::int AS answered,
             COUNT(*) FILTER (WHERE m.requires_human)::int AS escalated
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1
           ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT COALESCE(m.confidence, 'baja') AS confidence, COUNT(*)::int AS count
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1`,
          params,
        ),
        db.query(
          `SELECT
             COUNT(*)::int AS tickets_created,
             COUNT(*) FILTER (WHERE status = 'abierto' AND created_at < now() - interval '3 days')::int AS open_over_3d
           FROM itsi.tickets
           WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${tAreaClause}`,
          params,
        ),
      ]);

      return {
        totals: msgRes.rows[0],
        daily: dailyRes.rows,
        confidence: confRes.rows,
        tickets: ticketRes.rows[0],
      };
    },

    async getUsageBreakdown({ from, to, area, page, pageSize }) {
      const af = buildAreaFilter(area, 3);
      const params = [from, to, ...af.params];
      const offset = (page - 1) * pageSize;

      const [hourlyRes, weekdayRes, statsRes, channelRes, tableRes, countRes] = await Promise.all([
        db.query(
          `SELECT EXTRACT(HOUR FROM (m.created_at AT TIME ZONE '${TZ}'))::int AS hour, COUNT(*)::int AS count
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1 ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT EXTRACT(DOW FROM (m.created_at AT TIME ZONE '${TZ}'))::int AS dow, COUNT(*)::int AS count
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1 ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE cardinality(m.source_chunk_ids) > 0 AND NOT m.requires_human)::int AS answered,
             COUNT(*) FILTER (WHERE m.meta->>'reason' = 'out_of_scope')::int AS out_of_scope,
             COUNT(*) FILTER (WHERE m.requires_human AND COALESCE(m.meta->>'reason', '') <> 'out_of_scope')::int AS no_info,
             COALESCE(AVG(m.response_ms), 0)::float AS avg_ms,
             COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY m.response_ms), 0)::float AS p50_ms,
             COALESCE(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY m.response_ms), 0)::float AS p90_ms,
             COUNT(DISTINCT m.conversation_id)::int AS unique_sessions
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}`,
          params,
        ),
        db.query(
          `SELECT c.channel, COUNT(*)::int AS count
           FROM itsi.messages m
           JOIN itsi.conversations c ON c.id = m.conversation_id
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1`,
          params,
        ),
        db.query(
          `SELECT
             m.id,
             COALESCE(u.content, '') AS question,
             m.confidence,
             m.requires_human,
             cardinality(m.source_chunk_ids)::int AS sources_count,
             m.rating,
             m.response_ms,
             m.created_at
           FROM itsi.messages m
           LEFT JOIN LATERAL (
             SELECT content FROM itsi.messages u2
             WHERE u2.conversation_id = m.conversation_id AND u2.role = 'user' AND u2.created_at <= m.created_at
             ORDER BY u2.created_at DESC LIMIT 1
           ) u ON true
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           ORDER BY m.created_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, pageSize, offset],
        ),
        db.query(
          `SELECT COUNT(*)::int AS total
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}`,
          params,
        ),
      ]);

      return {
        hourly: hourlyRes.rows,
        weekday: weekdayRes.rows,
        stats: statsRes.rows[0],
        byChannel: channelRes.rows,
        rows: tableRes.rows,
        totalRows: countRes.rows[0]?.total || 0,
      };
    },

    async getTopicsAndQuestions({ from, to, area }) {
      const af = buildAreaFilter(area, 3);
      const params = [from, to, ...af.params];

      const [topicsRes, questionsRes] = await Promise.all([
        db.query(
          `SELECT
             COALESCE(d.title, 'Sin cobertura documental') AS topic,
             COUNT(*)::int AS count
           FROM itsi.messages m
           LEFT JOIN itsi.chunks ch ON ch.id = m.source_chunk_ids[1]
           LEFT JOIN itsi.documents d ON d.id = ch.document_id
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1
           ORDER BY 2 DESC
           LIMIT 10`,
          params,
        ),
        db.query(
          `SELECT COALESCE(u.content, '') AS question
           FROM itsi.messages m
           LEFT JOIN LATERAL (
             SELECT content FROM itsi.messages u2
             WHERE u2.conversation_id = m.conversation_id AND u2.role = 'user' AND u2.created_at <= m.created_at
             ORDER BY u2.created_at DESC LIMIT 1
           ) u ON true
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           LIMIT 2000`,
          params,
        ),
      ]);

      return {
        topTopics: topicsRes.rows,
        questions: questionsRes.rows.map((r) => r.question).filter(Boolean),
      };
    },

    async getGaps({ from, to, area }) {
      const af = buildAreaFilter(area, 3);
      const params = [from, to, ...af.params];

      const [gapsRes, neverCitedRes, mostCitedRes] = await Promise.all([
        db.query(
          `SELECT
             m.id,
             COALESCE(u.content, '') AS question,
             m.confidence,
             m.requires_human,
             m.rating,
             m.handled,
             m.created_at
           FROM itsi.messages m
           LEFT JOIN LATERAL (
             SELECT content FROM itsi.messages u2
             WHERE u2.conversation_id = m.conversation_id AND u2.role = 'user' AND u2.created_at <= m.created_at
             ORDER BY u2.created_at DESC LIMIT 1
           ) u ON true
           WHERE m.role = 'assistant'
             AND (m.requires_human OR m.confidence = 'baja' OR m.rating = -1)
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           ORDER BY m.created_at DESC
           LIMIT 500`,
          params,
        ),
        db.query(
          `SELECT d.id, d.doc_code, d.title
           FROM itsi.documents d
           WHERE d.status = 'vigente'
             AND NOT EXISTS (
               SELECT 1 FROM itsi.messages m
               JOIN itsi.chunks ch ON ch.id = ANY(m.source_chunk_ids)
               WHERE ch.document_id = d.id
                 AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             )
           ORDER BY d.title ASC
           LIMIT 50`,
          [from, to],
        ),
        db.query(
          `SELECT d.id, d.doc_code, d.title, COUNT(*)::int AS citations
           FROM itsi.messages m
           JOIN itsi.chunks ch ON ch.id = ANY(m.source_chunk_ids)
           JOIN itsi.documents d ON d.id = ch.document_id
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
           GROUP BY d.id, d.doc_code, d.title
           ORDER BY citations DESC
           LIMIT 10`,
          [from, to],
        ),
      ]);

      return {
        rawGaps: gapsRes.rows,
        neverCitedDocs: neverCitedRes.rows,
        mostCitedDocs: mostCitedRes.rows,
      };
    },

    async getTicketsReport({ from, to, area }) {
      const areaClause = area ? 'AND suggested_area = $3' : '';
      const params = area ? [from, to, area] : [from, to];

      const [summaryRes, dailyRes, areaRes, listRes] = await Promise.all([
        db.query(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status = 'abierto')::int AS open_count,
             COUNT(*) FILTER (WHERE status = 'en_proceso')::int AS in_progress_count,
             COUNT(*) FILTER (WHERE status = 'cerrado')::int AS closed_count,
             COUNT(*) FILTER (WHERE status = 'abierto' AND created_at < now() - interval '3 days')::int AS open_over_3d,
             COALESCE(AVG(EXTRACT(EPOCH FROM (closed_at - created_at)) / 3600.0) FILTER (WHERE closed_at IS NOT NULL), 0)::float AS avg_resolution_hours,
             COUNT(*) FILTER (WHERE notified = true)::int AS notified_ok,
             COUNT(*) FILTER (WHERE notified = false)::int AS notified_failed
           FROM itsi.tickets
           WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${areaClause}`,
          params,
        ),
        db.query(
          `SELECT TO_CHAR((created_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
           FROM itsi.tickets
           WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${areaClause}
           GROUP BY 1 ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT suggested_area AS area, COUNT(*)::int AS count
           FROM itsi.tickets
           WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${areaClause}
           GROUP BY 1 ORDER BY 2 DESC`,
          params,
        ),
        db.query(
          `SELECT ticket_code, suggested_area, status, notified, created_at, closed_at
           FROM itsi.tickets
           WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${areaClause}
           ORDER BY created_at DESC
           LIMIT 100`,
          params,
        ),
      ]);

      return {
        summary: summaryRes.rows[0],
        daily: dailyRes.rows,
        byArea: areaRes.rows,
        rows: listRes.rows,
      };
    },

    async getSatisfaction({ from, to, area }) {
      const af = buildAreaFilter(area, 3);
      const params = [from, to, ...af.params];

      const [summaryRes, dailyRes, negativeRes] = await Promise.all([
        db.query(
          `SELECT
             COUNT(*)::int AS total_answers,
             COUNT(*) FILTER (WHERE m.rating = 1)::int AS helpful,
             COUNT(*) FILTER (WHERE m.rating = -1)::int AS not_helpful,
             COUNT(*) FILTER (WHERE m.rating IS NOT NULL)::int AS total_rated
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}`,
          params,
        ),
        db.query(
          `SELECT
             TO_CHAR((m.created_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS day,
             COUNT(*) FILTER (WHERE m.rating = 1)::int AS helpful,
             COUNT(*) FILTER (WHERE m.rating = -1)::int AS not_helpful
           FROM itsi.messages m
           WHERE m.role = 'assistant' AND m.rating IS NOT NULL
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1 ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT
             m.id,
             COALESCE(u.content, '') AS question,
             m.content AS answer,
             m.confidence,
             m.created_at
           FROM itsi.messages m
           LEFT JOIN LATERAL (
             SELECT content FROM itsi.messages u2
             WHERE u2.conversation_id = m.conversation_id AND u2.role = 'user' AND u2.created_at <= m.created_at
             ORDER BY u2.created_at DESC LIMIT 1
           ) u ON true
           WHERE m.role = 'assistant' AND m.rating = -1
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           ORDER BY m.created_at DESC
           LIMIT 50`,
          params,
        ),
      ]);

      return {
        summary: summaryRes.rows[0],
        daily: dailyRes.rows,
        negativeRows: negativeRes.rows,
      };
    },

    async getDocumentsReport({ from, to }) {
      const [summaryRes, listRes] = await Promise.all([
        db.query(`
          SELECT
            COUNT(*) FILTER (WHERE status = 'vigente')::int AS active_docs,
            COUNT(*) FILTER (WHERE status = 'derogado')::int AS repealed_docs,
            COUNT(*) FILTER (WHERE status = 'borrador')::int AS draft_docs,
            COUNT(*) FILTER (WHERE status = 'vigente' AND valid_to IS NOT NULL AND valid_to BETWEEN CURRENT_DATE AND CURRENT_DATE + 30)::int AS expiring_30d,
            COUNT(*) FILTER (WHERE status = 'vigente' AND valid_to IS NOT NULL AND valid_to < CURRENT_DATE)::int AS expired_still_active,
            (SELECT COUNT(*)::int FROM itsi.chunks) AS total_chunks,
            COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM itsi.chunks c WHERE c.document_id = d.id))::int AS without_chunks
          FROM itsi.documents d
        `),
        db.query(
          `SELECT
             d.id, d.doc_code, d.title, d.status, d.valid_to,
             (SELECT COUNT(*)::int FROM itsi.chunks c WHERE c.document_id = d.id) AS chunk_count,
             (SELECT COUNT(*)::int FROM itsi.messages m
              JOIN itsi.chunks ch ON ch.id = ANY(m.source_chunk_ids)
              WHERE ch.document_id = d.id
                AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date) AS citations
           FROM itsi.documents d
           ORDER BY citations DESC, d.title ASC
           LIMIT 100`,
          [from, to],
        ),
      ]);

      return {
        summary: summaryRes.rows[0],
        documents: listRes.rows,
      };
    },

    async getAiPerformance({ from, to, area }) {
      const af = buildAreaFilter(area, 3);
      const params = [from, to, ...af.params];

      const [summaryRes, modelByDayRes, histRes] = await Promise.all([
        db.query(
          `SELECT
             COUNT(*)::int AS total_queries,
             COUNT(*) FILTER (WHERE m.llm_called)::int AS llm_calls,
             COUNT(*) FILTER (WHERE NOT m.llm_called)::int AS resolved_without_llm,
             COUNT(*) FILTER (WHERE m.used_fallback)::int AS fallback_uses,
             COUNT(*) FILTER (WHERE m.meta->>'reason' = 'upstream_error')::int AS upstream_errors,
             COALESCE(SUM(m.tokens_in), 0)::int AS total_tokens_in,
             COALESCE(SUM(m.tokens_out), 0)::int AS total_tokens_out
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}`,
          params,
        ),
        db.query(
          `SELECT
             TO_CHAR((m.created_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS day,
             COALESCE(m.model_used, 'sin-llm') AS model,
             COUNT(*)::int AS count
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1, 2 ORDER BY 1 ASC`,
          params,
        ),
        db.query(
          `SELECT
             CASE
               WHEN m.top_similarity IS NULL THEN 'sin_similitud'
               WHEN m.top_similarity < 0.4 THEN '0.0-0.4'
               WHEN m.top_similarity < 0.6 THEN '0.4-0.6'
               WHEN m.top_similarity < 0.75 THEN '0.6-0.75'
               ELSE '0.75-1.0'
             END AS bucket,
             COUNT(*)::int AS count
           FROM itsi.messages m
           WHERE m.role = 'assistant'
             AND (m.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date
             ${af.clause}
           GROUP BY 1 ORDER BY 1 ASC`,
          params,
        ),
      ]);

      return {
        summary: summaryRes.rows[0],
        modelByDay: modelByDayRes.rows,
        similarityHistogram: histRes.rows,
      };
    },

    async generateDemoData() {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM itsi.tickets WHERE is_demo = true');
        await client.query('DELETE FROM itsi.conversations WHERE is_demo = true');

        const { rows: chunkRows } = await client.query('SELECT id FROM itsi.chunks LIMIT 5');
        const sampleChunkIds = chunkRows.map((r) => r.id);

        const now = Date.now();
        for (let i = 0; i < 300; i += 1) {
          const item = DEMO_QUESTIONS[i % DEMO_QUESTIONS.length];
          const daysAgo = i % 30;
          const hourOffset = 8 + (i % 12);
          const createdAt = new Date(now - daysAgo * 86400000 - (23 - hourOffset) * 3600000);
          const channel = i % 5 === 0 ? 'embed' : 'web';
          const sessionId = `demo-session-${Math.floor(i / 2)}`;

          const convRes = await client.query(
            `INSERT INTO itsi.conversations (session_id, channel, is_demo, created_at)
             VALUES ($1, $2, true, $3) RETURNING id`,
            [sessionId, channel, createdAt.toISOString()],
          );
          const convId = convRes.rows[0].id;

          await client.query(
            `INSERT INTO itsi.messages (conversation_id, role, content, is_demo, created_at)
             VALUES ($1, 'user', $2, true, $3)`,
            [convId, item.q, createdAt.toISOString()],
          );

          const isLow = item.conf === 'baja';
          const rating = i % 3 === 0 ? (isLow ? -1 : 1) : null;
          const responseMs = 350 + (i % 9) * 120;
          const topSim = isLow ? 0.32 : item.conf === 'media' ? 0.63 : 0.84;
          const usedChunks = !isLow && sampleChunkIds.length > 0 ? [sampleChunkIds[0]] : [];

          await client.query(
            `INSERT INTO itsi.messages (
               conversation_id, role, content, source_chunk_ids, confidence, requires_human,
               suggested_area, rating, response_ms, model_used, used_fallback, top_similarity,
               llm_called, tokens_in, tokens_out, is_demo, created_at
             ) VALUES ($1,'assistant',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true,$15)`,
            [
              convId,
              isLow
                ? 'No cuento con información oficial suficiente para responder esta consulta.'
                : `Respuesta demostrativa basada en documentos oficiales sobre: ${item.q}`,
              usedChunks,
              item.conf,
              isLow,
              item.area,
              rating,
              responseMs,
              isLow ? null : 'gemini-2.5-flash',
              !isLow && i % 25 === 0,
              topSim,
              !isLow,
              isLow ? 0 : 420,
              isLow ? 0 : 140,
              new Date(createdAt.getTime() + responseMs).toISOString(),
            ],
          );
        }

        const areas = ['Secretaría', 'Financiero', 'Otro'];
        const statuses = ['abierto', 'en_proceso', 'cerrado'];
        for (let t = 0; t < 25; t += 1) {
          const daysAgo = (t * 2) % 28;
          const createdAt = new Date(now - daysAgo * 86400000);
          const status = statuses[t % 3];
          const closedAt =
            status === 'cerrado'
              ? new Date(createdAt.getTime() + 18 * 3600000).toISOString()
              : null;
          const code = `ITSI-DEMO-${String(t + 1).padStart(4, '0')}-${crypto.randomBytes(2).toString('hex')}`;
          await client.query(
            `INSERT INTO itsi.tickets (
               ticket_code, suggested_area, summary, consent, status, notified,
               notify_attempts, is_demo, created_at, updated_at, closed_at
             ) VALUES ($1,$2,$3,false,$4,$5,1,true,$6,$6,$7)`,
            [
              code,
              areas[t % 3],
              `Solicitud de demostración #${t + 1} sobre trámite institucional.`,
              status,
              t % 6 !== 0,
              createdAt.toISOString(),
              closedAt,
            ],
          );
        }

        await client.query('COMMIT');
        return { queriesCreated: 300, ticketsCreated: 25 };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async clearDemoData() {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const tRes = await client.query('DELETE FROM itsi.tickets WHERE is_demo = true');
        const cRes = await client.query('DELETE FROM itsi.conversations WHERE is_demo = true');
        await client.query('COMMIT');
        return {
          deletedTickets: tRes.rowCount || 0,
          deletedConversations: cRes.rowCount || 0,
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
