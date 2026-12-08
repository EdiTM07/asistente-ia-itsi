import { httpClient } from '../../../shared/api/http-client.js';

function triggerDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}

export const documentsApi = {
  list({ status = '', search = '' } = {}) {
    const sp = new URLSearchParams();
    if (status) sp.set('status', status);
    if (search.trim()) sp.set('search', search.trim());
    const qs = sp.toString();
    return httpClient.get(`/admin/documents${qs ? `?${qs}` : ''}`);
  },

  uploadSingle(formData) {
    return httpClient.post('/admin/documents', formData);
  },

  getChunks(id) {
    return httpClient.get(`/admin/documents/${encodeURIComponent(id)}/chunks`);
  },

  updateStatus(id, status) {
    return httpClient.patch(`/admin/documents/${encodeURIComponent(id)}/status`, { status });
  },

  remove(id) {
    return httpClient.delete(`/admin/documents/${encodeURIComponent(id)}`);
  },

  reprocess(id) {
    return httpClient.post(`/admin/documents/${encodeURIComponent(id)}/reprocess`, {});
  },

  async downloadTemplate(type) {
    const path =
      type === 'manifest' ? '/admin/templates/manifest.csv' : '/admin/templates/document.md';
    const blob = await httpClient.get(path, { responseType: 'blob' });
    triggerDownload(blob, type === 'manifest' ? 'manifiesto.csv' : 'plantilla-documento.md');
  },

  bulkPreview(formData) {
    return httpClient.post('/admin/documents/bulk/preview', formData);
  },

  bulkStart(formData) {
    return httpClient.post('/admin/documents/bulk', formData);
  },

  bulkStatus(batchId) {
    return httpClient.get(`/admin/documents/bulk/${encodeURIComponent(batchId)}`);
  },

  async bulkDownloadReport(batchId) {
    const blob = await httpClient.get(
      `/admin/documents/bulk/${encodeURIComponent(batchId)}/report.csv`,
      { responseType: 'blob' },
    );
    triggerDownload(blob, `informe-lote-${batchId}.csv`);
  },

  bulkRetryFailed(batchId) {
    return httpClient.post(`/admin/documents/bulk/${encodeURIComponent(batchId)}/retry-failed`, {});
  },
};
