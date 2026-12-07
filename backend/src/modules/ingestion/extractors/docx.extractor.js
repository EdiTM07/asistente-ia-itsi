import mammoth from 'mammoth';
import { normalizeDocumentText } from '../../../shared/text/normalize-text.js';

/**
 * Extracts text from a `.docx` buffer using `mammoth`, preserving heading structure as Markdown.
 * @param {Buffer} buffer
 * @returns {Promise<{ text: string, pages: Array<{ page: number | null, text: string }>, metadata: Record<string, string>, requiresOcr: boolean }>}
 */
export async function extractDocx(buffer) {
  const result = await mammoth.convertToMarkdown({ buffer });
  const text = normalizeDocumentText(result.value || '');

  return {
    text,
    pages: text ? [{ page: null, text }] : [],
    metadata: {},
    requiresOcr: false,
  };
}
