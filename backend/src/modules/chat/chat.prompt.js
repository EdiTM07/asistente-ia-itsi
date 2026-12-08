export const CHAT_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    sourceIds: {
      type: 'array',
      items: { type: 'string' },
    },
    confidence: {
      type: 'string',
      enum: ['alta', 'media', 'baja'],
    },
    requiresHuman: { type: 'boolean' },
    suggestedArea: {
      type: 'string',
      enum: ['Secretaría', 'Financiero', 'Otro'],
    },
    outOfScope: { type: 'boolean' },
  },
  required: ['answer', 'sourceIds', 'confidence', 'requiresHuman', 'suggestedArea', 'outOfScope'],
};

/**
 * Escapes quotes inside XML-like prompt attributes.
 * @param {string | null | undefined} value
 * @returns {string}
 */
function escAttr(value) {
  return String(value ?? '').replace(/"/g, '&quot;');
}

/**
 * Builds the delimited user prompt (`<contexto>...</contexto><pregunta>...</pregunta>`)
 * per section 9.3 of ROADMAP.md to mitigate prompt injection.
 * @param {{
 *   maskedQuestion: string,
 *   chunks: Array<{ id: string, documentTitle: string, section: string | null, validFrom: string | null, content: string }>,
 *   keyFacts: Array<{ id: string, topic: string, factLabel: string, factValue: string }>
 * }} params
 * @returns {string}
 */
export function buildChatUserPrompt({ maskedQuestion, chunks = [], keyFacts = [] }) {
  const lines = ['<contexto>'];

  for (const chunk of chunks) {
    lines.push(
      `  <fragmento id="${escAttr(chunk.id)}" documento="${escAttr(chunk.documentTitle)}" seccion="${escAttr(chunk.section || 'General')}" vigencia="${escAttr(chunk.validFrom || 'vigente')}">${chunk.content}</fragmento>`,
    );
  }

  for (const fact of keyFacts) {
    lines.push(
      `  <dato_clave id="${escAttr(fact.id)}" tema="${escAttr(fact.topic)}" etiqueta="${escAttr(fact.factLabel)}">${fact.factValue}</dato_clave>`,
    );
  }

  lines.push('</contexto>');
  lines.push(`<pregunta>${maskedQuestion}</pregunta>`);

  return lines.join('\n');
}
