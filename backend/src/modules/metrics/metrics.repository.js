/**
 * Creates the metrics repository executing aggregated PostgreSQL queries
 * grouped in `America/Guayaquil` timezone.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createMetricsRepository({ db }) {
  return {
    async getDashboardSummary() {
      const [messagesRes, ticketsRes, docsRes] = await Promise.all([
        db.query(`
          SELECT
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND (created_at AT TIME ZONE 'America/Guayaquil')::date = (now() AT TIME ZONE 'America/Guayaquil')::date
            )::int AS queries_today,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '7 days'
            )::int AS queries_7d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '30 days'
            )::int AS queries_30d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '30 days'
                AND COALESCE(array_length(source_chunk_ids, 1), 0) > 0
                AND NOT requires_human
            )::int AS answered_with_sources_30d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '30 days'
                AND requires_human
            )::int AS escalated_30d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '30 days'
                AND rating = 1
            )::int AS helpful_30d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND created_at >= now() - INTERVAL '30 days'
                AND rating IS NOT NULL
            )::int AS rated_30d,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND confidence = 'alta'
            )::int AS confidence_high,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND confidence = 'media'
            )::int AS confidence_medium,
            COUNT(*) FILTER (
              WHERE role = 'assistant'
                AND confidence = 'baja'
            )::int AS confidence_low
          FROM itsi.messages
        `),
        db.query(`
          SELECT
            COUNT(*) FILTER (WHERE status = 'abierto')::int AS open_tickets,
            COUNT(*) FILTER (WHERE status = 'en_proceso')::int AS in_progress_tickets,
            COUNT(*) FILTER (WHERE status = 'cerrado')::int AS closed_tickets
          FROM itsi.tickets
        `),
        db.query(`
          SELECT
            (SELECT COUNT(*)::int FROM itsi.documents WHERE status = 'vigente') AS active_documents,
            (SELECT COUNT(*)::int FROM itsi.chunks c JOIN itsi.documents d ON d.id = c.document_id WHERE d.status = 'vigente') AS total_chunks
        `),
      ]);

      const m = messagesRes.rows[0];
      const t = ticketsRes.rows[0];
      const d = docsRes.rows[0];

      return {
        queriesToday: Number(m.queries_today),
        queries7d: Number(m.queries_7d),
        queries30d: Number(m.queries_30d),
        answeredWithSources30d: Number(m.answered_with_sources_30d),
        escalated30d: Number(m.escalated_30d),
        helpful30d: Number(m.helpful_30d),
        rated30d: Number(m.rated_30d),
        confidenceHigh: Number(m.confidence_high),
        confidenceMedium: Number(m.confidence_medium),
        confidenceLow: Number(m.confidence_low),
        openTickets: Number(t.open_tickets),
        inProgressTickets: Number(t.in_progress_tickets),
        closedTickets: Number(t.closed_tickets),
        activeDocuments: Number(d.active_documents),
        totalChunks: Number(d.total_chunks),
      };
    },

    /**
     * Returns daily query counts for the last `days` days in `America/Guayaquil`.
     * @param {number} days
     */
    async getDailyTimeseries(days) {
      const result = await db.query(
        `WITH date_range AS (
           SELECT generate_series(
             ((now() AT TIME ZONE 'America/Guayaquil')::date - ($1::int - 1)),
             (now() AT TIME ZONE 'America/Guayaquil')::date,
             INTERVAL '1 day'
           )::date AS day
         ),
         daily AS (
           SELECT
             (created_at AT TIME ZONE 'America/Guayaquil')::date AS day,
             COUNT(*)::int AS total,
             COUNT(*) FILTER (
               WHERE COALESCE(array_length(source_chunk_ids, 1), 0) > 0 AND NOT requires_human
             )::int AS answered_with_sources,
             COUNT(*) FILTER (WHERE requires_human)::int AS escalated
           FROM itsi.messages
           WHERE role = 'assistant'
             AND (created_at AT TIME ZONE 'America/Guayaquil')::date >= ((now() AT TIME ZONE 'America/Guayaquil')::date - ($1::int - 1))
           GROUP BY 1
         )
         SELECT
           to_char(dr.day, 'YYYY-MM-DD') AS date,
           COALESCE(d.total, 0)::int AS total,
           COALESCE(d.answered_with_sources, 0)::int AS answered_with_sources,
           COALESCE(d.escalated, 0)::int AS escalated
         FROM date_range dr
         LEFT JOIN daily d ON d.day = dr.day
         ORDER BY dr.day ASC`,
        [days],
      );

      return result.rows.map((r) => ({
        date: String(r.date),
        total: Number(r.total),
        answeredWithSources: Number(r.answered_with_sources),
        escalated: Number(r.escalated),
      }));
    },

    /**
     * Fetches unhandled unanswered/low-confidence/negative-rated assistant messages
     * paired with their immediately preceding user question in the same conversation.
     * @param {number} limit
     */
    async getGroupedUnansweredQuestions(limit) {
      const result = await db.query(
        `WITH paired AS (
           SELECT
             a.id AS assistant_message_id,
             a.suggested_area,
             a.confidence,
             a.requires_human,
             a.rating,
             a.created_at,
             (
               SELECT u.content
               FROM itsi.messages u
               WHERE u.conversation_id = a.conversation_id
                 AND u.role = 'user'
                 AND u.created_at <= a.created_at
               ORDER BY u.created_at DESC
               LIMIT 1
             ) AS user_question
           FROM itsi.messages a
           WHERE a.role = 'assistant'
             AND a.handled = false
             AND (a.requires_human OR a.confidence = 'baja' OR a.rating = -1)
         )
         SELECT
           lower(regexp_replace(trim(user_question), '\\s+', ' ', 'g')) AS normalized_question,
           MAX(user_question) AS sample_question,
           COUNT(*)::int AS count,
           array_agg(assistant_message_id ORDER BY created_at DESC) AS message_ids,
           MAX(created_at) AS last_asked_at,
           MAX(suggested_area) AS suggested_area
         FROM paired
         WHERE user_question IS NOT NULL AND trim(user_question) <> ''
         GROUP BY 1
         ORDER BY count DESC, last_asked_at DESC
         LIMIT $1`,
        [limit],
      );

      return result.rows.map((r) => ({
        normalizedQuestion: String(r.normalized_question),
        sampleQuestion: String(r.sample_question),
        count: Number(r.count),
        messageIds: Array.isArray(r.message_ids) ? r.message_ids.map(String) : [],
        lastAskedAt: new Date(String(r.last_asked_at)).toISOString(),
        suggestedArea: r.suggested_area ? String(r.suggested_area) : 'Otro',
      }));
    },

    async markQuestionHandled(messageId) {
      const result = await db.query(
        `UPDATE itsi.messages
         SET handled = true
         WHERE id = $1 AND role = 'assistant'
         RETURNING id`,
        [messageId],
      );
      return result.rowCount > 0;
    },
  };
}
