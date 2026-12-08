import { ES } from '../../shared/i18n/es.js';

export const TICKET_CONSTANTS = Object.freeze({
  MIN_SUMMARY_CHARS: 10,
  MAX_SUMMARY_CHARS: 1000,
  MAX_NAME_CHARS: 120,
  MAX_CONTACT_CHARS: 160,
});

export const TICKET_CODE_REGEX = /^ITSI-\d{4}-\d{4,}$/;

/**
 * Validates ticket creation form fields before submitting to the API.
 * @param {{ summary: string, contactInfo?: string, consent: boolean }} values
 * @returns {{ summary?: string, consent?: string }}
 */
export function validateTicketForm(values) {
  const errors = {};
  const trimmedSummary = (values.summary || '').trim();
  const hasContact = Boolean(values.contactInfo && values.contactInfo.trim().length > 0);

  if (trimmedSummary.length < TICKET_CONSTANTS.MIN_SUMMARY_CHARS) {
    errors.summary = ES.tickets.errSummaryShort;
  } else if (trimmedSummary.length > TICKET_CONSTANTS.MAX_SUMMARY_CHARS) {
    errors.summary = ES.tickets.errSummaryLong;
  }

  if (hasContact && !values.consent) {
    errors.consent = ES.tickets.errConsentRequired;
  }

  return errors;
}

/**
 * Formats an ISO timestamp in Ecuador Spanish locale.
 * @param {string} iso
 * @returns {string}
 */
export function formatDateTimeEc(iso) {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
