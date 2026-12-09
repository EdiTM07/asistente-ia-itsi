import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '../services/documents.api.js';

export function useDocuments(filters, chunksDocId) {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['admin-documents', filters],
    queryFn: () => documentsApi.list(filters),
  });

  const chunksQuery = useQuery({
    queryKey: ['admin-document-chunks', chunksDocId],
    queryFn: () => documentsApi.getChunks(chunksDocId),
    enabled: Boolean(chunksDocId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-documents'] });

  const uploadSingle = useMutation({
    mutationFn: (formData) => documentsApi.uploadSingle(formData),
    onSuccess: invalidate,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => documentsApi.updateStatus(id, status),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id) => documentsApi.remove(id),
    onSuccess: invalidate,
  });

  const reprocess = useMutation({
    mutationFn: (id) => documentsApi.reprocess(id),
    onSuccess: invalidate,
  });

  const undoVersion = useMutation({
    mutationFn: ({ documentId, previousDocumentId }) =>
      documentsApi.undoVersion(documentId, previousDocumentId),
    onSuccess: invalidate,
  });

  return {
    documents: listQuery.data?.documents || [],
    isLoading: listQuery.isLoading,
    chunks: chunksQuery.data?.chunks || [],
    isChunksLoading: chunksQuery.isLoading,
    uploadSingle,
    updateStatus,
    remove,
    reprocess,
    undoVersion,
    downloadTemplate: documentsApi.downloadTemplate,
  };
}
