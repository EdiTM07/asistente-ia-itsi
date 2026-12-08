import { httpClient } from '../../../shared/api/http-client.js';

export const ticketsApi = {
  /**
   * Creates a public derivation ticket.
   * @param {{ sessionId?: string, summary: string, contactName?: string, contactInfo?: string, consent: boolean }} payload
   */
  createTicket(payload) {
    return httpClient.post('/tickets', payload);
  },

  /**
   * Fetches the non-PII public status of a ticket by its code.
   * @param {string} code
   */
  getTicketStatus(code) {
    return httpClient.get(`/tickets/${encodeURIComponent(code)}/status`);
  },
};
