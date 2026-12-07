/**
 * @typedef {Object} SuggestedQuestion
 * @property {string} id
 * @property {string} text
 * @property {number} position
 * @property {boolean} isActive
 */

/**
 * Maps a raw `itsi.suggested_questions` row to a `SuggestedQuestion`.
 * @param {Record<string, unknown>} row
 * @returns {SuggestedQuestion}
 */
export function mapSuggestedQuestionRow(row) {
  return {
    id: String(row.id),
    text: String(row.text),
    position: Number(row.position),
    isActive: Boolean(row.is_active),
  };
}
