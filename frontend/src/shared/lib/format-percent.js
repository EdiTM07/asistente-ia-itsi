/**
 * Formats a numeric percentage (0–100) with one decimal place when needed.
 * @param {number | null | undefined} value
 * @returns {string}
 */
export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0 %';
  }
  const num = Number(value);
  const rounded = Math.round(num * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} %`;
}
