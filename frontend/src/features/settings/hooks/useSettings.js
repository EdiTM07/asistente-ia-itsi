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

  const updateQuestion = useMutation({
    mutationFn: ({ id, payload }) => settingsApi.updateSuggestedQuestion(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-suggested-questions'] }),
  });

  const deleteQuestion = useMutation({
    mutationFn: (id) => settingsApi.deleteSuggestedQuestion(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-suggested-questions'] }),
  });

  const loadSampleData = useMutation({
    mutationFn: () => settingsApi.loadSampleData(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-documents'] }),
  });

  const clearSampleData = useMutation({
    mutationFn: () => settingsApi.clearSampleData(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-documents'] }),
  });

  const generateDemoReports = useMutation({
    mutationFn: () => settingsApi.generateDemoReports(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-report'] }),
  });

  const clearDemoReports = useMutation({
    mutationFn: () => settingsApi.clearDemoReports(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-report'] }),
  });

  return {
    settings: settingsQuery.data?.settings || null,
    aiInfo: settingsQuery.data?.aiInfo || null,
    isLoading: settingsQuery.isLoading,
    suggestedQuestions: questionsQuery.data?.questions || [],
    updateSettings,
    testAi,
    testWebhook,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    loadSampleData,
    clearSampleData,
    generateDemoReports,
    clearDemoReports,
  };
}
