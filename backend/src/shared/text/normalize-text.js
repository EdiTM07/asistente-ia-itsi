/**
 * Converts Markdown pipe tables into self-contained readable rows:
 * "Header1: Val1, Header2: Val2".
 * @param {string} text
 * @returns {string}
 */
function flattenMarkdownTables(text) {
  const lines = text.split('\n');
  const output = [];
  let i = 0;

  while (i < lines.length) {
    const headerLine = lines[i];
    const separatorLine = lines[i + 1];

    const isTableStart =
      headerLine &&
      separatorLine &&
      headerLine.includes('|') &&
      /^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(separatorLine);

    if (!isTableStart) {
      output.push(headerLine);
      i += 1;
      continue;
    }

    const parseCells = (line) =>
      line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.trim());

    const headers = parseCells(headerLine);
    i += 2;

    while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
      const cells = parseCells(lines[i]);
      const pairs = headers
        .map((header, idx) => {
          const val = cells[idx] ?? '';
          if (!header && !val) {
            return null;
          }
          return header ? `${header}: ${val}` : val;
        })
        .filter(Boolean);
      if (pairs.length > 0) {
        output.push(`- ${pairs.join(', ')}`);
      }
      i += 1;
    }
  }

  return output.join('\n');
}

/**
 * Cleans extracted document text: normalizes line endings, removes soft hyphen line breaks,
 * strips standalone page numbers, flattens Markdown tables, and collapses excess whitespace.
 * @param {string} rawText
 * @returns {string}
 */
export function normalizeDocumentText(rawText) {
  if (!rawText) {
    return '';
  }

  let text = rawText.replace(/^\uFEFF/, '');
  text = text.replace(/\r\n?/g, '\n');
  // Rejoin hyphenated line breaks (e.g. "adminis-\ntrativo")
  text = text.replace(/([A-Za-zÁÉÍÓÚáéíóúÑñ])-\n([a-zápéíóúñ])/g, '$1$2');
  // Remove standalone page number lines ("Página 2 de 5", "- 3 -", "3")
  text = text.replace(/^\s*(?:p[aá]gina\s+\d+(?:\s+de\s+\d+)?|-\s*\d+\s*-|\d{1,3})\s*$/gim, '');
  text = flattenMarkdownTables(text);
  // Collapse runs of spaces/tabs on each line
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trimEnd())
    .join('\n');
  // Collapse 3+ consecutive newlines to 2
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}
