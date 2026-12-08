import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '../services/tickets.api.js';

export function useAdminTickets(filters, selectedTicketId) {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['admin-tickets', filters],
    queryFn: () => ticketsApi.listAdmin(filters),
  });

  const detailQuery = useQuery({
    queryKey: ['admin-ticket-detail', selectedTicketId],
    queryFn: () => ticketsApi.getAdminDetail(selectedTicketId),
    enabled: Boolean(selectedTicketId),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => ticketsApi.updateAdmin(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ticket-detail', selectedTicketId] });
    },
  });

  const resendMutation = useMutation({
    mutationFn: (id) => ticketsApi.resendNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ticket-detail', selectedTicketId] });
    },
  });

  const exportCsv = async () => {
    const blob = await ticketsApi.exportCsv(filters);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tickets-itsi.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return {
    tickets: listQuery.data?.tickets || [],
    isLoading: listQuery.isLoading,
    detail: detailQuery.data || null,
    isDetailLoading: detailQuery.isLoading,
    updateTicket: updateMutation,
    resendNotification: resendMutation,
    exportCsv,
  };
}
