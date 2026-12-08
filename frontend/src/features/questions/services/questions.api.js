import { httpClient } from '../../../shared/api/http-client.js';

export const questionsApi = {
  getUnanswered(limit = 50) {
    return httpClient.get(`/admin/questions/unanswered?limit=${limit}`);
  },
  markHandled(id) {
    return httpClient.patch(`/admin/questions/${encodeURIComponent(id)}/handled`, {});
  },
};
