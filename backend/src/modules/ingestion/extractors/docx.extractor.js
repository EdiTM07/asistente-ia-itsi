import mammoth from 'mammoth';
import { normalizeDocumentText } from '../../../shared/text/normalize-text.js';

const VALID_DOC_TYPES = new Set([
  'reglamento',
  'instructivo',
  'formato',
  'calendario',
  'arancel',
  'circular',
  'faq',
]);

function stripHtmlTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function normKey(label) {
  return String(label || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

/**
 * Parses an optional ITSI metadata table at the beginning of the DOCX HTML.
 * @param {string} html
 */
function parseTemplateMetadataTable(html) {
  const tableMatch = html.match(/^\s*<table[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) {
    return { metadata: {}, bodyHtml: html };
  }

  const rowMatches = [...tableMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  const meta = {};
  let recognized = 0;

  for (const row of rowMatches) {
    const cells = [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      stripHtmlTags(c[1]),
    );
    if (cells.length < 2) continue;
    const key = normKey(cells[0]);
    const val = cells[1].trim();
    if (!val) continue;

    if (key === 'titulo' || key === 'title') {
      meta.title = val;
      recognized += 1;
    } else if (key === 'tipo' || key === 'doc type' || key === 'tipo de documento') {
      const lower = val.toLowerCase();
      if (VALID_DOC_TYPES.has(lower)) {
        meta.docType = lower;
        recognized += 1;
      }
    } else if (key === 'codigo' || key === 'doc code' || key === 'doc id') {
      meta.docCode = val;
      recognized += 1;
    } else if (key === 'vigencia desde' || key === 'vigente desde') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        meta.validFrom = val;
        recognized += 1;
      }
    } else if (key === 'vigencia hasta' || key === 'vigente hasta') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        meta.validTo = val;
        recognized += 1;
      }
    } else if (key === 'resolucion' || key === 'fuente oficial') {
      meta.sourceRef = val;
      recognized += 1;
    }
  }

  if (recognized < 2) {
    return { metadata: {}, bodyHtml: html };
  }

  meta.fromTemplate = 'true';
  return { metadata: meta, bodyHtml: html.slice(tableMatch[0].length) };
}

function htmlToStructuredMarkdown(html) {
  const md = String(html || '')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_, inner) => `\n\n# ${stripHtmlTags(inner)}\n\n`)
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_, inner) => `\n\n## ${stripHtmlTags(inner)}\n\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_, inner) => `\n\n### ${stripHtmlTags(inner)}\n\n`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n- ${stripHtmlTags(inner)}`)
    .replace(/<\/(p|div|tr)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  return normalizeDocumentText(md);
}

/**
 * Extracts text from a `.docx` buffer using `mammoth`.
 * Recognizes optional ITSI template metadata table and Heading 1/2 styles as chunk boundaries.
 * @param {Buffer} buffer
 */
export async function extractDocx(buffer) {
  const htmlRes = await mammoth.convertToHtml({ buffer });
  const rawHtml = htmlRes.value || '';
  const { metadata, bodyHtml } = parseTemplateMetadataTable(rawHtml);

  let text = '';
  if (metadata.fromTemplate) {
    text = htmlToStructuredMarkdown(bodyHtml);
  } else {
    const mdRes = await mammoth.convertToMarkdown({ buffer });
    text = normalizeDocumentText(mdRes.value || htmlToStructuredMarkdown(rawHtml));
  }

  return {
    text,
    pages: text ? [{ page: null, text }] : [],
    rawPageCount: 1,
    metadata,
    requiresOcr: false,
  };
}
