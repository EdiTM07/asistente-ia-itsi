const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
// Ecuadorian mobile/landline patterns (+593..., 09XXXXXXXX, (02) 234-5678, etc.)
const PHONE_REGEX =
  /(?:\+593[\s.-]?|0)(?:9[\s.-]?\d[\s.-]?\d{3}[\s.-]?\d{4}|[2-7][\s.-]?\d{3}[\s.-]?\d{4})\b|\(\s*0[2-7]\s*\)\s*\d{3}[\s.-]?\d{4}\b/g;
// Ecuadorian 10-digit national ID (cédula), optional hyphen before last digit
const CEDULA_REGEX = /\b(?:0[1-9]|1\d|2[0-4]|30)\d{7}-?\d\b/g;

/**
 * Masks personal identifiable information (emails, phone numbers, Ecuadorian 10-digit IDs)
 * before sending user text to AI providers or storing it in the database.
 * @param {string} text
 * @returns {string}
 */
export function maskPii(text) {
  if (!text) {
    return '';
  }
  return text
    .replace(EMAIL_REGEX, '[correo oculto]')
    .replace(PHONE_REGEX, '[teléfono oculto]')
    .replace(CEDULA_REGEX, '[cédula oculta]');
}
