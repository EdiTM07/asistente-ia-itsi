/**
 * Creates the chat repository for `itsi.conversations` and `itsi.messages`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createChatRepository({ db }) {
  return {
    /**
     * Finds an existing conversation by `session_id` or creates a new one.
     * @param {{ sessionId: string, channel?: 'web'|'embed' }} input
     * @returns {Promise<{ id: string, sessionId: string, channel: string }>}
     */
    async findOrCreateConversation({ sessionId, channel = 'web' }) {
      const existing = await db.query(
        `SELECT id, session_id, channel
         FROM itsi.conversations
         WHERE session_id = $1
         ORDER BY created_at DESC
         LIMIT 1`,
        [sessionId],
      );

      if (existing.rowCount > 0) {
        const row = existing.rows[0];
        return {
          id: String(row.id),
          sessionId: String(row.session_id),
          channel: String(row.channel),
        };
      }

      const inserted = await db.query(
        `INSERT INTO itsi.conversations (session_id, channel)
         VALUES ($1, $2)
         RETURNING id, session_id, channel`,
        [sessionId, channel],
      );
      const row = inserted.rows[0];
      return {
        id: String(row.id),
        sessionId: String(row.session_id),
        channel: String(row.channel),
      };
    },

    /**
     * Returns the content of the most recent user message in a conversation, if any.
     * @param {string} conversationId
     * @returns {Promise<string | null>}
     */
    async findLastUserMessageContent(conversationId) {
      const result = await db.query(
        `SELECT content
         FROM itsi.messages
         WHERE conversation_id = $1 AND role = 'user'
         ORDER BY created_at DESC
         LIMIT 1`,
        [conversationId],
      );
      return result.rowCount > 0 ? String(result.rows[0].content) : null;
    },

    /**
     * Inserts a message (`user` or `assistant`) into `itsi.messages`.
     * @param {Record<string, unknown>} msg
     * @returns {Promise<{ id: string }>}
     */
    async insertMessage(msg) {
      const result = await db.query(
        `INSERT INTO itsi.messages (
           conversation_id, role, content, source_chunk_ids, confidence, requires_human,
           suggested_area, response_ms, model_used, used_fallback, top_similarity,
           llm_called, tokens_in, tokens_out, meta
         )
         VALUES ($1, $2, $3, $4::uuid[], $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb)
         RETURNING id`,
        [
          msg.conversationId,
          msg.role,
          msg.content,
          msg.sourceChunkIds || [],
          msg.confidence ?? null,
          Boolean(msg.requiresHuman),
          msg.suggestedArea ?? null,
          msg.responseMs ?? null,
          msg.modelUsed ?? null,
          Boolean(msg.usedFallback),
          msg.topSimilarity ?? null,
          Boolean(msg.llmCalled),
          msg.tokensIn ?? null,
          msg.tokensOut ?? null,
          JSON.stringify(msg.meta || {}),
        ],
      );
      return { id: String(result.rows[0].id) };
    },

    /**
     * Updates the rating (`1` or `-1`) of an assistant message.
     * @param {string} messageId
     * @param {1|-1} rating
     * @returns {Promise<boolean>}
     */
    async updateMessageRating(messageId, rating) {
      const result = await db.query(
        `UPDATE itsi.messages
         SET rating = $2
         WHERE id = $1 AND role = 'assistant'`,
        [messageId, rating],
      );
      return result.rowCount > 0;
    },
  };
}
