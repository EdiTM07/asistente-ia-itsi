import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../services/users.api.js';

export function useUsers() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-users'] });

  const listQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => usersApi.list(),
  });

  const create = useMutation({
    mutationFn: (payload) => usersApi.create(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }) => usersApi.update(id, payload),
    onSuccess: invalidate,
  });

  return {
    users: listQuery.data?.users || [],
    isLoading: listQuery.isLoading,
    create,
    update,
  };
}
