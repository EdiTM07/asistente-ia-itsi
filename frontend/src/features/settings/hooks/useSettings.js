import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../services/settings.api.js';

export function useSettings() {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => settingsApi.getSettings(),
  });

  const questionsQuery = useQuery({
    queryKey: ['admin-suggested-questions'],
    queryFn: () => settingsApi.listSuggestedQuestions(),
  });

  const updateSettings = useMutation({
    mutationFn: (payload) => settingsApi.updateSettings(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
  });

  const testAi = useMutation({
    mutationFn: () => settingsApi.testAi(),
  });

  const testWebhook = useMutation({
    mutationFn: () => settingsApi.testWebhook(),
  });

  const createQuestion = useMutation({
    mutationFn: (payload) => settingsApi.createSuggestedQuestion(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-suggested-questions'] }),
  });

  const deleteQuestion = useMutation({
    mutationFn: (id) => settingsApi.deleteSuggestedQuestion(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-suggested-questions'] }),
  });

  return {
    settings: settingsQuery.data?.settings || null,
    isLoading: settingsQuery.isLoading,
    suggestedQuestions: questionsQuery.data?.questions || [],
    updateSettings,
    testAi,
    testWebhook,
    createQuestion,
    deleteQuestion,
  };
}
