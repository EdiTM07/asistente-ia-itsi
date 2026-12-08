import { httpClient } from '../../../shared/api/http-client.js';

export const authApi = {
  me() {
    return httpClient.get('/auth/me', { notifyUnauthorized: false });
  },
  login(credentials) {
    return httpClient.post('/auth/login', credentials, { notifyUnauthorized: false });
  },
  logout() {
    return httpClient.post('/auth/logout', {}, { notifyUnauthorized: false });
  },
};
