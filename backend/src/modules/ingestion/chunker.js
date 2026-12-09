import { estimateTokens } from '../../shared/text/estimate-tokens.js';

const HEADING_REGEX = /^(#{1,3})\s+(.+)$/;
const ARTICLE_REGEX = /^((?:Art(?:[ií]culo|\.)\s*\d+[A-Za-z0-9.-]*)(?:\s*[-:.–]\s*.*)?)$/i;

/**
 * Splits a list of pages into structural sections based on Markdown headings or Article markers.
 * @param {Array<{ page: number | null, text: string }>} pages
 * @returns {Array<{ section: string, page: number | null, body: string }>}
 */
function splitIntoSections(pages) {
  const hasExplicitStructure = pages.some((p) =>
    p.text.split('\n').some((l) => {
      const t = l.trim();
      return HEADING_REGEX.test(t) || ARTICLE_REGEX.test(t);
    }),
  );

  // Headingless multi-page PDF: keep page boundaries so every chunk preserves its exact page number
  if (!hasExplicitStructure && pages.length > 1) {
    return pages
      .filter((p) => p.text.trim().length > 0)
      .map((p) => ({
        section: p.page ? `Página ${p.page}` : 'General',
        page: p.page,
        body: p.text.trim(),
      }));
  }

  const sections = [];
  let current = { section: 'General', page: pages[0]?.page ?? null, lines: [] };

  const flush = () => {
    const body = current.lines.join('\n').trim();
    if (body) {
      sections.push({ section: current.section, page: current.page, body });
    }
  };

  for (const pageEntry of pages) {
    const lines = pageEntry.text.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      const headingMatch = trimmed.match(HEADING_REGEX);
      const articleMatch = !headingMatch ? trimmed.match(ARTICLE_REGEX) : null;

      if (headingMatch || articleMatch) {
        flush();
        const headingTitle = headingMatch ? headingMatch[2].trim() : articleMatch[1].trim();
        current = {
          section: headingTitle,
          page: pageEntry.page,
          lines: articleMatch ? [trimmed] : [],
        };
      } else {
        if (current.page === null && pageEntry.page !== null) {
          current.page = pageEntry.page;
        }
        current.lines.push(line);
      }
    }
  }

  flush();
  return sections;
}

/**
 * Splits a single oversized paragraph by words into pieces within `maxTokens` with ~10% overlap.
 * @param {string} paragraph
 * @param {number} maxTokens
 * @param {number} overlapRatio
 * @returns {string[]}
 */
function splitOversizedParagraph(paragraph, maxTokens, overlapRatio) {
  const maxChars = maxTokens * 4;
  const overlapChars = Math.max(40, Math.floor(maxChars * overlapRatio));
  const words = paragraph.split(/\s+/).filter(Boolean);
  const pieces = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      pieces.push(current);
      const tail = current.slice(-overlapChars);
      const firstSpace = tail.indexOf(' ');
      const cleanTail = firstSpace > 0 ? tail.slice(firstSpace + 1) : tail;
      current = cleanTail ? `${cleanTail} ${word}` : word;
    } else {
      current = candidate;
    }
  }

  if (current) {
    pieces.push(current);
  }
  return pieces;
}

/**
 * Splits a section body into chunks within `[minTokens, maxTokens]` using paragraphs and overlap.
 * @param {string} body
 * @param {number} maxTokens
 * @param {number} overlapRatio
 * @returns {string[]}
 */
function splitSectionBody(body, maxTokens, overlapRatio) {
  if (estimateTokens(body) <= maxTokens) {
    return [body];
  }

  const rawParagraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParagraphs.length === 1 && estimateTokens(rawParagraphs[0]) > maxTokens) {
    return splitOversizedParagraph(rawParagraphs[0], maxTokens, overlapRatio);
  }

  const paragraphs = rawParagraphs.flatMap((p) =>
    estimateTokens(p) > maxTokens ? splitOversizedParagraph(p, maxTokens, overlapRatio) : [p],
  );

  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    const candidate = current ? `${current}\n\n${para}` : para;
    if (estimateTokens(candidate) > maxTokens && current) {
      chunks.push(current);
      const overlapChars = Math.floor(current.length * overlapRatio);
      const overlapText = overlapChars > 20 ? current.slice(-overlapChars).trim() : '';
      const withOverlap = overlapText ? `${overlapText}\n\n${para}` : para;
      current = estimateTokens(withOverlap) <= maxTokens ? withOverlap : para;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Chunks extracted document pages structurally (300-700 tokens target, merging <40 tokens),
 * prefixing each chunk with `[Title] > [Section]`.
 * @param {{
 *   title: string,
 *   pages: Array<{ page: number | null, text: string }>,
 *   maxTokens?: number,
 *   minTokens?: number,
 *   overlapRatio?: number
 * }} input
 * @returns {Array<{ section: string, page: number | null, position: number, content: string, tokens: number }>}
 */
export function chunkDocument({
  title,
  pages,
  maxTokens = 700,
  minTokens = 40,
  overlapRatio = 0.1,
}) {
  if (!Array.isArray(pages) || pages.length === 0) {
    return [];
  }

  const sections = splitIntoSections(pages);
  if (sections.length === 0) {
    return [];
  }

  const cleanTitle = (title || 'Documento oficial').trim();

  /** @type {Array<{ section: string, page: number | null, body: string }>} */
  const rawChunks = [];
  for (const sec of sections) {
    const prefixTokens = estimateTokens(`[${cleanTitle}] > [${sec.section}]\n`);
    const bodyBudget = Math.max(80, maxTokens - prefixTokens);
    const pieces = splitSectionBody(sec.body, bodyBudget, overlapRatio);
    for (const piece of pieces) {
      rawChunks.push({ section: sec.section, page: sec.page, body: piece });
    }
  }

  // Merge tiny chunks (< minTokens) with previous chunk when it fits within maxTokens
  /** @type {Array<{ section: string, page: number | null, body: string }>} */
  const merged = [];
  for (const item of rawChunks) {
    if (estimateTokens(item.body) < minTokens && merged.length > 0) {
      const prev = merged[merged.length - 1];
      const combined = `${prev.body}\n\n${item.body}`;
      const combinedWithPrefix = `[${cleanTitle}] > [${prev.section}]\n${combined}`;
      if (estimateTokens(combinedWithPrefix) <= maxTokens) {
        prev.body = combined;
        continue;
      }
    }
    merged.push({ ...item });
  }

  // If the first chunk was tiny and there's a second chunk, merge forward if it fits
  if (merged.length > 1 && estimateTokens(merged[0].body) < minTokens) {
    const combined = `${merged[0].body}\n\n${merged[1].body}`;
    if (estimateTokens(`[${cleanTitle}] > [${merged[1].section}]\n${combined}`) <= maxTokens) {
      merged[1].body = combined;
      merged.shift();
    }
  }

  return merged.map((chunk, idx) => {
    const content = `[${cleanTitle}] > [${chunk.section}]\n${chunk.body}`;
    return {
      section: chunk.section,
      page: chunk.page,
      position: idx + 1,
      content,
      tokens: estimateTokens(content),
    };
  });
}
