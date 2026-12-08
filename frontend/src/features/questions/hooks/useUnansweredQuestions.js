import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { questionsApi } from '../services/questions.api.js';

export function useUnansweredQuestions() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin-unanswered-questions'],
    queryFn: () => questionsApi.getUnanswered(50),
  });

  const markHandled = useMutation({
    mutationFn: (id) => questionsApi.markHandled(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-unanswered-questions'] });
    },
  });

  return {
    questions: query.data?.questions || [],
    isLoading: query.isLoading,
    markHandled,
  };
}
