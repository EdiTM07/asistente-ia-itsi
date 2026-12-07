/**
 * Parses an RFC-4180 CSV string (supporting UTF-8 BOM, quoted fields, escaped quotes, CRLF/LF)
 * into an array of objects keyed by normalized lowercase header names.
 * @param {string} rawCsv
 * @returns {{ headers: string[], rows: Array<Record<string, string>> }}
 */
export function parseCsvRecords(rawCsv) {
  const text = (rawCsv || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const matrix = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        matrix.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      matrix.push(row);
    }
  }

  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  const rows = matrix.slice(1).map((cells) => {
    /** @type {Record<string, string>} */
    const record = {};
    for (let idx = 0; idx < headers.length; idx += 1) {
      record[headers[idx]] = (cells[idx] ?? '').trim();
    }
    return record;
  });

  return { headers, rows };
}
