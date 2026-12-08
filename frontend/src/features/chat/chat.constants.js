export const CHAT_CONSTANTS = Object.freeze({
  SESSION_STORAGE_KEY: 'itsi_chat_session_id',
  SEND_COOLDOWN_MS: 2000,
  DEFAULT_MAX_CHARS: 500,
  SPEECH_LOCALES: ['es-EC', 'es-ES'],
  HUMAN_REQUEST_PATTERNS: [
    /hablar\s+con\s+(un|una)\s+(funcionario|persona|asesor|agente|humano)/i,
    /atenci[oó]n\s+humana/i,
    /derivaci[oó]n/i,
    /generar\s+(un\s+)?ticket/i,
  ],
});

/**
 * Checks whether a user question explicitly asks to speak with a human staff member.
 * @param {string} text
 * @returns {boolean}
 */
export function asksForHuman(text) {
  return CHAT_CONSTANTS.HUMAN_REQUEST_PATTERNS.some((pattern) => pattern.test(text || ''));
}
