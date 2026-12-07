import { normalizeDocumentText } from '../../../shared/text/normalize-text.js';

const FRONTMATTER_KEY_MAP = {
  doc_id: 'docCode',
  doc_code: 'docCode',
  titulo: 'title',
  title: 'title',
  tipo: 'docType',
  doc_type: 'docType',
  version: 'version',
  fecha_emision: 'issuedOn',
  issued_on: 'issuedOn',
  vigencia_desde: 'validFrom',
  valid_from: 'validFrom',
  vigencia_hasta: 'validTo',
  valid_to: 'validTo',
  estado: 'status',
  status: 'status',
  fuente_oficial: 'sourceRef',
  source_ref: 'sourceRef',
};

/**
 * Parses a simple YAML frontmatter block (`--- ... ---`) at the top of a Markdown file.
 * @param {string} rawText
 * @returns {{ metadata: Record<string, string>, body: string }}
 */
export function parseYamlFrontmatter(rawText) {
  const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { metadata: {}, body: normalized };
  }

  /** @type {Record<string, string>} */
  const metadata = {};
  const yamlBlock = match[1];
  for (const line of yamlBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      continue;
    }
    const rawKey = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const mappedKey = FRONTMATTER_KEY_MAP[rawKey];
    if (!mappedKey) {
      continue;
    }
    let val = trimmed.slice(colonIdx + 1).trim();
    val = val.replace(/^['"]|['"]$/g, '').trim();
    if (val) {
      metadata[mappedKey] = val;
    }
  }

  return { metadata, body: match[2] };
}

/**
 * Extracts text and optional YAML frontmatter metadata from `.md` or `.txt` buffers.
 * @param {Buffer} buffer
 * @returns {Promise<{ text: string, pages: Array<{ page: number | null, text: string }>, metadata: Record<string, string>, requiresOcr: boolean }>}
 */
export async function extractMarkdownOrText(buffer) {
  const raw = buffer.toString('utf8');
  const { metadata, body } = parseYamlFrontmatter(raw);
  const text = normalizeDocumentText(body);

  return {
    text,
    pages: text ? [{ page: null, text }] : [],
    metadata,
    requiresOcr: false,
  };
}
