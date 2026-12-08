/**
 * Maps a raw `itsi.tickets` row to a camelCase domain object.
 * @param {Record<string, unknown>} row
 */
export function mapTicketRow(row) {
  return {
    id: String(row.id),
    ticketCode: String(row.ticket_code),
    suggestedArea: String(row.suggested_area),
    summary: String(row.summary),
    contactName: row.contact_name ? String(row.contact_name) : null,
    contactInfo: row.contact_info ? String(row.contact_info) : null,
    consent: Boolean(row.consent),
    status: String(row.status),
    assignedTo: row.assigned_to ? String(row.assigned_to) : null,
    assignedToName: row.assigned_to_name ? String(row.assigned_to_name) : null,
    resolutionNote: row.resolution_note ? String(row.resolution_note) : null,
    conversationId: row.conversation_id ? String(row.conversation_id) : null,
    notified: Boolean(row.notified),
    notifyAttempts: Number(row.notify_attempts ?? 0),
    notifyLastError: row.notify_last_error ? String(row.notify_last_error) : null,
    isDemo: Boolean(row.is_demo),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
    closedAt: row.closed_at ? new Date(String(row.closed_at)).toISOString() : null,
  };
}

/**
 * Maps a ticket row to the strictly non-PII public status contract (`GET /tickets/:code/status`).
 * Never exposes contactName, contactInfo, or summary.
 * @param {Record<string, unknown>} row
 */
export function mapPublicTicketStatus(row) {
  return {
    status: String(row.status),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}
