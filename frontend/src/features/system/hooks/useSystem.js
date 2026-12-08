import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../services/system.api.js';

export function useSystem() {
  const queryClient = useQueryClient();

  const verifyQuery = useQuery({
    queryKey: ['admin-system-verify'],
    queryFn: () => systemApi.verify(),
  });

  const auditQuery = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => systemApi.listAudit(50),
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-system-verify'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit'] });
    queryClient.invalidateQueries({ queryKey: ['admin-documents'] });
  };

  const loadSample = useMutation({
    mutationFn: () => systemApi.loadSampleData(),
    onSuccess: refreshAll,
  });

  const clearSample = useMutation({
    mutationFn: () => systemApi.clearSampleData(),
    onSuccess: refreshAll,
  });

  return {
    verification: verifyQuery.data || null,
    isVerifying: verifyQuery.isFetching,
    refetchVerify: verifyQuery.refetch,
    auditLogs: auditQuery.data?.logs || auditQuery.data?.entries || [],
    loadSample,
    clearSample,
  };
}
