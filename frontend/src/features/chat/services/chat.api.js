import { httpClient } from '../../../shared/api/http-client.js';

export const chatApi = {
  getPublicConfig() {
    return httpClient.get('/public/config', { notifyUnauthorized: false });
  },

  sendMessage({ sessionId, question, channel = 'web' }) {
    return httpClient.post(
      '/chat',
      { sessionId, question, channel },
      { notifyUnauthorized: false },
    );
  },

  rateMessage({ messageId, rating }) {
    return httpClient.post(`/chat/${messageId}/rating`, { rating }, { notifyUnauthorized: false });
  },
};
