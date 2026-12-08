import { httpClient } from '../../../shared/api/http-client.js';

export const dashboardApi = {
  getSummary() {
    return httpClient.get('/admin/metrics/summary');
  },
  getTimeseries(range = '7d') {
    return httpClient.get(`/admin/metrics/timeseries?range=${encodeURIComponent(range)}`);
  },
};
