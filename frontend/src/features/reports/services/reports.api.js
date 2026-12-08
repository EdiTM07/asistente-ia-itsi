import { httpClient } from '../../../shared/api/http-client.js';

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const reportsApi = {
  getTab(tab, params) {
    return httpClient.get(`/admin/reports/${encodeURIComponent(tab)}${buildQuery(params)}`);
  },
  async downloadExport({ format, tab, ...params }) {
    const blob = await httpClient.get(
      `/admin/reports/export${buildQuery({ format, tab, ...params })}`,
      { responseType: 'blob' },
    );
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-${tab}.${format}`;
    link.click();
    window.URL.revokeObjectURL(url);
  },
  draftAiSummary(payload) {
    return httpClient.post('/admin/reports/ai-summary', payload);
  },
  generateDemoData() {
    return httpClient.post('/admin/reports/demo-data', {});
  },
  clearDemoData() {
    return httpClient.delete('/admin/reports/demo-data');
  },
};
