const JUNK_TITLE_PATTERNS = [
  /^microsoft\s+word\s*[-–—:]/i,
  /^microsoft\s+powerpoint\s*[-–—:]/i,
  /^untitled/i,
  /^sin\s+t[ií]tulo/i,
  /^documento\s*\d*$/i,
  /^document\s*\d*$/i,
  /^slide\s*\d*$/i,
  /^powerpoint\s+presentation/i,
  /\.pdf$/i,
  /\.docx?$/i,
];

const MONTHS_ES = {
  enero: '01',
  febrero: '02',
  marzo: '03',
  abril: '04',
  mayo: '05',
  junio: '06',
  julio: '07',
  agosto: '08',
  septiembre: '09',
  setiembre: '09',
  octubre: '10',
  noviembre: '11',
  diciembre: '12',
};

const DOC_TYPE_KEYWORDS = [
  { type: 'reglamento', re: /\b(reglamento|estatuto|normativa|ordenanza)\b/i },
  {
    type: 'arancel',
    re: /\b(arancel|aranceles|tarifa|costo|pago|pagos|cuota|tasa|devoluci[oó]n)\b/i,
  },
  {
    type: 'calendario',
    re: /\b(calendario|cronograma|fechas?\s+acad[eé]mic|periodo\s+acad[eé]mic)\b/i,
  },
  { type: 'formato', re: /\b(formato|formulario|solicitud\s+tipo|plantilla)\b/i },
  { type: 'circular', re: /\b(circular|memorando|oficio|comunicado)\b/i },
  { type: 'faq', re: /\b(preguntas\s+frecuentes|faq)\b/i },
  {
    type: 'instructivo',
    re: /\b(instructivo|gu[ií]a|manual|procedimiento|requisitos|matr[ií]cula|beca|titulaci[oó]n)\b/i,
  },
];

const AI_META_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    docType: {
      type: 'string',
      enum: ['reglamento', 'instructivo', 'formato', 'calendario', 'arancel', 'circular', 'faq'],
    },
    validFrom: { type: 'string' },
    sourceRef: { type: 'string' },
  },
  required: ['title', 'docType'],
};

/**
 * Checks if a candidate title from PDF/DOCX properties is junk (e.g. "Microsoft Word - ...").
 * @param {string} raw
 * @returns {boolean}
 */
export function isJunkTitle(raw) {
  const s = String(raw || '').trim();
  if (s.length < 4) return true;
  return JUNK_TITLE_PATTERNS.some((re) => re.test(s));
}

/**
 * Cleans a filename into a human-readable document title.
 * @param {string} fileName
 * @returns {string}
 */
export function titleFromFileName(fileName) {
  const base = String(fileName || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Documento institucional';
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/**
 * Extracts the first meaningful heading line from document text.
 * @param {string} text
 * @returns {string | null}
 */
export function extractFirstHeading(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20);

  for (const line of lines) {
    const mdMatch = line.match(/^#{1,2}\s+(.+)$/);
    if (mdMatch && !isJunkTitle(mdMatch[1]) && mdMatch[1].length <= 160) {
      return mdMatch[1].trim();
    }
  }

  for (const line of lines) {
    const clean = line.replace(/^#+\s*/, '').trim();
    if (
      clean.length >= 8 &&
      clean.length <= 120 &&
      !clean.endsWith('.') &&
      !/^(p[aá]gina|page)\s+\d+/i.test(clean) &&
      !isJunkTitle(clean)
    ) {
      return clean;
    }
  }

  return null;
}

/**
 * Infers `docType` from title and leading text using Spanish keywords.
 * @param {string} title
 * @param {string} sampleText
 * @returns {string}
 */
export function suggestDocType(title, sampleText) {
  const combined = `${title || ''} ${(sampleText || '').slice(0, 1200)}`;
  for (const rule of DOC_TYPE_KEYWORDS) {
    if (rule.re.test(combined)) {
      return rule.type;
    }
  }
  return 'instructivo';
}

/**
 * Detects an ISO date (YYYY-MM-DD) from the first pages via regex.
 * @param {string} sampleText
 * @returns {string | null}
 */
export function detectDateFromText(sampleText) {
  const head = String(sampleText || '').slice(0, 2500);

  const isoMatch = head.match(/\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) return isoMatch[0];

  const dmyMatch = head.match(/\b(0?[1-9]|[12]\d|3[01])[/.-](0?[1-9]|1[0-2])[/.-](20\d{2})\b/);
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, '0');
    const mm = dmyMatch[2].padStart(2, '0');
    return `${dmyMatch[3]}-${mm}-${dd}`;
  }

  const esMatch = head.match(
    /\b(0?[1-9]|[12]\d|3[01])\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de(?:l)?\s+(20\d{2})\b/i,
  );
  if (esMatch) {
    const dd = esMatch[1].padStart(2, '0');
    const mm = MONTHS_ES[esMatch[2].toLowerCase()];
    if (mm) return `${esMatch[3]}-${mm}-${dd}`;
  }

  return null;
}

/**
 * Detects an institutional resolution / official reference number from the first pages.
 * @param {string} sampleText
 * @returns {string | null}
 */
export function detectResolutionFromText(sampleText) {
  const head = String(sampleText || '').slice(0, 2500);
  const match = head.match(
    /\b((?:Resoluci[oó]n|Acuerdo|Circular|Oficio)\s+(?:Nro\.?|No\.?|N[°º]\.?|#)?\s*[A-Z0-9-]+(?:[-/][A-Z0-9]+)*|RES-[A-Z0-9-]{3,})\b/i,
  );
  return match ? match[1].trim() : null;
}

/**
 * Evaluates text extraction quality (chars/page & unreadable ratio).
 * @param {{ text: string, pages: Array<{ page: number | null, text: string }>, rawPageCount?: number }} input
 */
export function evaluateExtractionQuality({ text, pages, rawPageCount }) {
  const totalChars = String(text || '').length;
  const pageCount = Math.max(1, Number(rawPageCount || pages?.length || 1));
  const charsPerPage = Math.round(totalChars / pageCount);
  const raw = String(text || '');
  let badChars = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 0xfffd || (code >= 0 && code <= 8) || (code >= 14 && code <= 31)) {
      badChars += 1;
    }
  }
  const unreadableRatio = totalChars > 0 ? Math.round((badChars / totalChars) * 1000) / 1000 : 1;

  let level = 'buena';
  let warning = null;
  if (totalChars < 100 || unreadableRatio > 0.05) {
    level = 'baja';
    warning = 'Calidad de extracción baja: revisa el texto extraído antes de confirmar.';
  } else if (charsPerPage < 180 || unreadableRatio > 0.01) {
    level = 'media';
    warning = 'Poco texto por página: verifica que el documento no tenga tablas como imagen.';
  }

  return { pageCount, totalChars, charsPerPage, unreadableRatio, level, warning };
}

/**
 * Builds automatic metadata suggestions (never persisted without admin confirmation).
 * @param {{
 *   fileName: string,
 *   text: string,
 *   extractedMetadata?: Record<string, string>,
 *   llmProvider?: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   useAi?: boolean
 * }} input
 */
export async function suggestDocumentMetadata({
  fileName,
  text,
  extractedMetadata = {},
  llmProvider = null,
  useAi = false,
}) {
  const firstHeading = extractFirstHeading(text);
  const propTitle = !isJunkTitle(extractedMetadata.title) ? extractedMetadata.title.trim() : null;
  const fallbackTitle = titleFromFileName(fileName);

  const title = extractedMetadata.fromTemplate
    ? extractedMetadata.title || firstHeading || fallbackTitle
    : firstHeading || propTitle || fallbackTitle;

  const docType = extractedMetadata.docType || suggestDocType(title, text);
  const validFrom = extractedMetadata.validFrom || detectDateFromText(text) || '';
  const sourceRef = extractedMetadata.sourceRef || detectResolutionFromText(text) || '';
  const docCode = extractedMetadata.docCode || '';
  const version = extractedMetadata.version || '';

  let suggested = {
    docCode,
    title,
    docType,
    version,
    status: extractedMetadata.status || 'vigente',
    validFrom,
    validTo: extractedMetadata.validTo || '',
    sourceRef,
  };
  let aiSuggested = false;

  if (useAi && llmProvider && text.trim().length > 40) {
    try {
      const firstPage = text.slice(0, 3000);
      const aiRes = await llmProvider.generateJson({
        systemPrompt:
          'Extrae metadatos de la primera página de un documento administrativo del instituto ITSI. Devuelve JSON con title, docType, validFrom (YYYY-MM-DD o vacío) y sourceRef (número de resolución o vacío). No inventes fechas.',
        userPrompt: `Archivo: ${fileName}\n\nTexto:\n${firstPage}`,
        schema: AI_META_SCHEMA,
        temperature: 0.1,
      });
      const parsed = aiRes?.json || {};
      if (parsed.title && !isJunkTitle(parsed.title)) {
        suggested.title = String(parsed.title).trim().slice(0, 200);
      }
      if (parsed.docType) {
        suggested.docType = parsed.docType;
      }
      if (parsed.validFrom && /^\d{4}-\d{2}-\d{2}$/.test(parsed.validFrom)) {
        suggested.validFrom = parsed.validFrom;
      }
      if (parsed.sourceRef && String(parsed.sourceRef).trim()) {
        suggested.sourceRef = String(parsed.sourceRef).trim().slice(0, 200);
      }
      aiSuggested = true;
    } catch {
      // Fallback gracefully to heuristic suggestions
    }
  }

  const warnings = [];
  if (!suggested.validFrom) {
    warnings.push(
      'Sin fecha de vigencia: se cargará con advertencia y en las citas se mostrará la fecha de carga.',
    );
  }

  return { suggested, aiSuggested, warnings };
}
