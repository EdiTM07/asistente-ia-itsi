import { httpClient } from '../../../shared/api/http-client.js';

export const keyFactsApi = {
  list() {
    return httpClient.get('/admin/key-facts');
  },
  create(payload) {
    return httpClient.post('/admin/key-facts', payload);
  },
  update(id, payload) {
    return httpClient.patch(`/admin/key-facts/${encodeURIComponent(id)}`, payload);
  },
  remove(id) {
    return httpClient.delete(`/admin/key-facts/${encodeURIComponent(id)}`);
  },
  importCsv(file) {
    const fd = new FormData();
    fd.append('file', file);
    return httpClient.post('/admin/key-facts/import', fd);
  },
  listDocuments() {
    return httpClient.get('/admin/documents?status=vigente');
  },
  extractFromDocument(documentId) {
    return httpClient.post(
      `/admin/documents/${encodeURIComponent(documentId)}/extract-key-facts`,
      {},
    );
  },
};
