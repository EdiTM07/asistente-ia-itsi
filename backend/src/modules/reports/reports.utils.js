const SPANISH_STOPWORDS = new Set([
  'de',
  'la',
  'que',
  'el',
  'en',
  'y',
  'a',
  'los',
  'del',
  'se',
  'las',
  'por',
  'un',
  'para',
  'con',
  'no',
  'una',
  'su',
  'al',
  'lo',
  'como',
  'mas',
  'pero',
  'sus',
  'le',
  'ya',
  'o',
  'este',
  'si',
  'porque',
  'esta',
  'entre',
  'cuando',
  'muy',
  'sin',
  'sobre',
  'tambien',
  'me',
  'hasta',
  'hay',
  'donde',
  'quien',
  'desde',
  'todo',
  'nos',
  'durante',
  'todos',
  'uno',
  'les',
  'ni',
  'contra',
  'otros',
  'ese',
  'eso',
  'ante',
  'ellos',
  'cual',
  'puedo',
  'necesito',
  'quiero',
  'dato',
  'oculto',
]);

/**
 * Normalizes a Spanish question for grouping (lowercase, removes diacritics & punctuation).
 * @param {string} text
 * @returns {string}
 */
export function normalizeQuestion(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts top N keywords from an array of masked questions excluding Spanish stopwords.
 * @param {string[]} questions
 * @param {number} [limit=20]
 * @returns {Array<{ keyword: string, count: number }>}
 */
export function extractTopKeywords(questions, limit = 20) {
  const counts = new Map();
  for (const q of questions) {
    const words = normalizeQuestion(q).split(' ');
    for (const w of words) {
      if (w.length < 3 || SPANISH_STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([keyword, count]) => ({ keyword, count }));
}

/**
 * Resolves default 30-day range in YYYY-MM-DD (America/Guayaquil) when `from`/`to` are omitted.
 * @param {{ from?: string, to?: string }} params
 * @returns {{ from: string, to: string }}
 */
export function resolveDateRange({ from, to } = {}) {
  const nowStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(
    new Date(),
  );
  const resolvedTo = to || nowStr;
  if (from) {
    return { from, to: resolvedTo };
  }
  const d = new Date(`${resolvedTo}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 29);
  return { from: d.toISOString().slice(0, 10), to: resolvedTo };
}

/**
 * Computes the immediately preceding period of identical day length.
 * @param {string} from
 * @param {string} to
 * @returns {{ from: string, to: string }}
 */
export function computePreviousPeriod(from, to) {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  const days = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
  const prevEnd = new Date(start.getTime() - 86400000);
  const prevStart = new Date(prevEnd.getTime() - days * 86400000);
  return {
    from: prevStart.toISOString().slice(0, 10),
    to: prevEnd.toISOString().slice(0, 10),
  };
}

/**
 * Computes percentage variation between current and previous values.
 * @param {number} current
 * @param {number} previous
 */
export function computeDelta(current, previous) {
  const curr = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev === 0) {
    return { previous: prev, pct: curr === 0 ? 0 : 100, direction: curr > 0 ? 'up' : 'flat' };
  }
  const pct = Math.round(((curr - prev) / prev) * 1000) / 10;
  return { previous: prev, pct, direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat' };
}

/**
 * Generates up to 5 deterministic numeric findings in Spanish (no AI).
 * @param {Record<string, number>} kpis
 * @returns {string[]}
 */
export function generateRuleFindings(kpis) {
  const findings = [];
  if (kpis.totalQueries === 0) {
    findings.push('No se registraron consultas en el periodo seleccionado.');
    return findings;
  }
  findings.push(
    `Se atendieron ${kpis.totalQueries} consultas con una tasa de resolución automática del ${kpis.autoResolutionPct} %.`,
  );
  if (kpis.escalatedQueries > 0) {
    findings.push(
      `${kpis.escalatedQueries} consultas requirieron derivación humana y se generaron ${kpis.ticketsCreated} tickets.`,
    );
  }
  if (kpis.helpfulPct >= 80) {
    findings.push(
      `La satisfacción reportada por los usuarios alcanzó ${kpis.helpfulPct} % de calificaciones útiles.`,
    );
  } else if (kpis.ratedCount > 0) {
    findings.push(
      `La calificación útil fue del ${kpis.helpfulPct} % (${kpis.ratedCount} valoraciones); conviene revisar las respuestas marcadas como no útiles.`,
    );
  }
  if (kpis.avgLatencyMs > 0) {
    findings.push(
      `El tiempo medio de respuesta del asistente fue de ${Math.round(kpis.avgLatencyMs)} ms.`,
    );
  }
  if (kpis.openTicketsOver3Days > 0) {
    findings.push(
      `Alerta: existen ${kpis.openTicketsOver3Days} ticket(s) abierto(s) con más de 3 días sin cierre.`,
    );
  }
  return findings.slice(0, 5);
}

/**
 * Builds a UTF-8 CSV string with BOM so Excel renders Spanish accents properly.
 * @param {string[]} headers
 * @param {Array<Array<unknown>>} rows
 * @returns {string}
 */
export function toUtf8BomCsv(headers, rows) {
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.map(escape).join(',')];
  for (const row of rows) {
    lines.push(row.map(escape).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
