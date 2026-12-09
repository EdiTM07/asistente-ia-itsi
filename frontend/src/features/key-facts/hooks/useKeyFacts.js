import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keyFactsApi } from '../services/key-facts.api.js';

export function useKeyFacts() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-key-facts'] });

  const listQuery = useQuery({
    queryKey: ['admin-key-facts'],
    queryFn: () => keyFactsApi.list(),
  });

  const docsQuery = useQuery({
    queryKey: ['admin-key-facts-docs'],
    queryFn: () => keyFactsApi.listDocuments(),
  });

  const extractFromDoc = useMutation({
    mutationFn: (documentId) => keyFactsApi.extractFromDocument(documentId),
  });

  const create = useMutation({
    mutationFn: (payload) => keyFactsApi.create(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }) => keyFactsApi.update(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id) => keyFactsApi.remove(id),
    onSuccess: invalidate,
  });

  const importCsv = useMutation({
    mutationFn: (file) => keyFactsApi.importCsv(file),
    onSuccess: invalidate,
  });

  return {
    keyFacts: listQuery.data?.keyFacts || [],
    documents: docsQuery.data?.documents || [],
    isLoading: listQuery.isLoading,
    create,
    update,
    remove,
    importCsv,
    extractFromDoc,
  };
}
