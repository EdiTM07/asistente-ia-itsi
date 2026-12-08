import { httpClient } from '../../../shared/api/http-client.js';

export const usersApi = {
  list() {
    return httpClient.get('/admin/users');
  },
  create(payload) {
    return httpClient.post('/admin/users', payload);
  },
  update(id, payload) {
    return httpClient.patch(`/admin/users/${encodeURIComponent(id)}`, payload);
  },
};
