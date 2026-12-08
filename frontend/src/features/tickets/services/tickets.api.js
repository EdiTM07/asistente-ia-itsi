import { httpClient } from '../../../shared/api/http-client.js';

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const ticketsApi = {
  createTicket(payload) {
    return httpClient.post('/tickets', payload);
  },

  getTicketStatus(code) {
    return httpClient.get(`/tickets/${encodeURIComponent(code)}/status`);
  },

  listAdmin(filters = {}) {
    return httpClient.get(`/admin/tickets${buildQuery(filters)}`);
  },

  getAdminDetail(id) {
    return httpClient.get(`/admin/tickets/${encodeURIComponent(id)}`);
  },

  updateAdmin(id, payload) {
    return httpClient.patch(`/admin/tickets/${encodeURIComponent(id)}`, payload);
  },

  resendNotification(id) {
    return httpClient.post(`/admin/tickets/${encodeURIComponent(id)}/notify`, {});
  },

  exportCsv(filters = {}) {
    return httpClient.get(`/admin/tickets/export.csv${buildQuery(filters)}`, {
      responseType: 'blob',
    });
  },
};
