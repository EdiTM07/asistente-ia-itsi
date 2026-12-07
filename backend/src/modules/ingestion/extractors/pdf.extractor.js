import { extractText } from 'unpdf';
import { normalizeDocumentText } from '../../../shared/text/normalize-text.js';

const MIN_SELECTABLE_ALNUM_CHARS = 30;

/**
 * Extracts text page-by-page from a PDF buffer using `unpdf` (pure JS, no native dependencies).
 * Detects scanned PDFs (insufficient extractable text) and flags `requiresOcr: true`.
 * @param {Buffer} buffer
 * @returns {Promise<{ text: string, pages: Array<{ page: number, text: string }>, metadata: Record<string, string>, requiresOcr: boolean }>}
 */
export async function extractPdf(buffer) {
  const { text: rawPages } = await extractText(new Uint8Array(buffer), { mergePages: false });
  const pageList = Array.isArray(rawPages) ? rawPages : [String(rawPages || '')];

  const pages = pageList
    .map((pageText, idx) => ({
      page: idx + 1,
      text: normalizeDocumentText(pageText),
    }))
    .filter((entry) => entry.text.length > 0);

  const combined = pages.map((p) => p.text).join('\n\n');
  const alnumCount = (combined.match(/[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ]/g) || []).length;

  if (alnumCount < MIN_SELECTABLE_ALNUM_CHARS) {
    return {
      text: '',
      pages: [],
      metadata: {},
      requiresOcr: true,
    };
  }

  return {
    text: combined,
    pages,
    metadata: {},
    requiresOcr: false,
  };
}
