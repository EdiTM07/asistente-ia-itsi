import { httpClient } from '../../../shared/api/http-client.js';

export const systemApi = {
  verify() {
    return httpClient.get('/admin/system/verify');
  },
  loadSampleData() {
    return httpClient.post('/admin/system/sample-data', {});
  },
  clearSampleData() {
    return httpClient.delete('/admin/system/sample-data');
  },
  listAudit(limit = 50) {
    return httpClient.get(`/admin/audit?limit=${limit}`);
  },
};
