const DEFAULT_TZ = 'America/Guayaquil';

/**
 * Formats an ISO date/timestamp string in `America/Guayaquil` timezone (es-EC).
 * @param {string | Date | null | undefined} value
 * @param {{ includeTime?: boolean }} [options]
 * @returns {string}
 */
export function formatDate(value, { includeTime = false } = {}) {
  if (!value) {
    return '—';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const options = includeTime
    ? {
        timeZone: DEFAULT_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }
    : {
        timeZone: DEFAULT_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      };
  return new Intl.DateTimeFormat('es-EC', options).format(date);
}
