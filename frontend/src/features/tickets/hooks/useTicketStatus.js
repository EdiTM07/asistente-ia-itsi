import { useQuery } from '@tanstack/react-query';
import { TICKET_CODE_REGEX } from '../tickets.constants.js';
import { ticketsApi } from '../services/tickets.api.js';

/**
 * Query hook to fetch a ticket's public status (non-PII).
 * @param {string} code
 */
export function useTicketStatus(code) {
  const normalized = (code || '').trim().toUpperCase();
  const isValidCode = TICKET_CODE_REGEX.test(normalized);

  const query = useQuery({
    queryKey: ['ticket-status', normalized],
    queryFn: () => ticketsApi.getTicketStatus(normalized),
    enabled: isValidCode,
    retry: false,
  });

  return {
    normalizedCode: normalized,
    isValidCode,
    ...query,
  };
}
