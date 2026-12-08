import { useMutation } from '@tanstack/react-query';
import { ticketsApi } from '../services/tickets.api.js';

/**
 * Mutation hook to create a public derivation ticket.
 */
export function useCreateTicket() {
  return useMutation({
    mutationFn: (payload) => ticketsApi.createTicket(payload),
  });
}
