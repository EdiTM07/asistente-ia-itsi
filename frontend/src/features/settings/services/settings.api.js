import { httpClient } from '../../../shared/api/http-client.js';

export const settingsApi = {
  getSettings() {
    return httpClient.get('/admin/settings');
  },
  updateSettings(payload) {
    return httpClient.put('/admin/settings', payload);
  },
  testAi() {
    return httpClient.post('/admin/settings/test-ai', {});
  },
  testWebhook() {
    return httpClient.post('/admin/settings/test-webhook', {});
  },
  listSuggestedQuestions() {
    return httpClient.get('/admin/suggested-questions');
  },
  createSuggestedQuestion(payload) {
    return httpClient.post('/admin/suggested-questions', payload);
  },
  deleteSuggestedQuestion(id) {
    return httpClient.delete(`/admin/suggested-questions/${encodeURIComponent(id)}`);
  },
};
