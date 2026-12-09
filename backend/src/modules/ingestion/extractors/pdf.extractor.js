import { extractText, getMeta } from 'unpdf';
import { normalizeDocumentText } from '../../../shared/text/normalize-text.js';

const MIN_SELECTABLE_ALNUM_CHARS = 30;

/**
 * Extracts text page-by-page and basic PDF info metadata from a PDF buffer using `unpdf`.
 * Detects scanned PDFs (insufficient extractable text) and flags `requiresOcr: true`.
 * @param {Buffer} buffer
 */
export async function extractPdf(buffer) {
  const bytes = new Uint8Array(buffer);
  const { text: rawPages } = await extractText(bytes, { mergePages: false });
  const pageList = Array.isArray(rawPages) ? rawPages : [String(rawPages || '')];
  const rawPageCount = Math.max(1, pageList.length);

  let pdfTitle = '';
  try {
    const meta = await getMeta(bytes);
    pdfTitle = String(meta?.info?.Title || '').trim();
  } catch {
    pdfTitle = '';
  }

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
      rawPageCount,
      metadata: pdfTitle ? { title: pdfTitle } : {},
      requiresOcr: true,
    };
  }

  return {
    text: combined,
    pages,
    rawPageCount,
    metadata: pdfTitle ? { title: pdfTitle } : {},
    requiresOcr: false,
  };
}
