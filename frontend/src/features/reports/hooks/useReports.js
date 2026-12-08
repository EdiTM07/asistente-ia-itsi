import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi } from '../services/reports.api.js';

export function useReports(tab, params) {
  const queryClient = useQueryClient();

  const tabQuery = useQuery({
    queryKey: ['admin-report', tab, params],
    queryFn: () => reportsApi.getTab(tab, params),
  });

  const aiSummary = useMutation({
    mutationFn: (payload) => reportsApi.draftAiSummary(payload),
  });

  const generateDemo = useMutation({
    mutationFn: () => reportsApi.generateDemoData(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-report'] }),
  });

  const clearDemo = useMutation({
    mutationFn: () => reportsApi.clearDemoData(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-report'] }),
  });

  return {
    data: tabQuery.data || null,
    isLoading: tabQuery.isLoading,
    isFetching: tabQuery.isFetching,
    updatedAt: tabQuery.dataUpdatedAt,
    refetch: tabQuery.refetch,
    aiSummary,
    generateDemo,
    clearDemo,
    downloadExport: reportsApi.downloadExport,
  };
}
