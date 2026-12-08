import { formatTicketCode } from '../../core/domain/ticket-code.js';
import { NotFoundError } from '../../core/errors/index.js';

/**
 * Escapes a CSV cell value safely.
 * @param {unknown} val
 * @returns {string}
 */
function csvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Creates the tickets service handling atomic code generation, notification dispatch,
 * admin management, CSV export, and manual notification resend.
 * @param {{
 *   ticketRepository: ReturnType<import('./ticket.repository.js').createTicketRepository>,
 *   notificationService: ReturnType<import('../notifications/index.js').createNotificationsModule>['service'],
 *   runInTransaction: <T>(fn: (tx: import('pg').PoolClient) => Promise<T>) => Promise<T>,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   logger: import('pino').Logger
 * }} deps
 */
export function createTicketService({
  ticketRepository,
  notificationService,
  runInTransaction,
  auditService,
  logger,
}) {
  return {
    /**
     * Creates a ticket with an atomic `ITSI-AAAA-NNNN` code inside a transaction,
     * then dispatches the webhook notification OUTSIDE the transaction so failures never lose the ticket.
     * @param {{ sessionId?: string, summary: string, contactName?: string, contactInfo?: string, consent: boolean }} input
     */
    async createPublicTicket(input) {
      const year = new Date().getUTCFullYear();
      const contactInfo = input.contactInfo?.trim() || null;
      const contactName = input.contactName?.trim() || null;

      const created = await runInTransaction(async (tx) => {
        const seq = await ticketRepository.nextSequenceForYear(year, tx);
        const ticketCode = formatTicketCode(year, seq);
        const { conversationId, suggestedArea } = await ticketRepository.findConversationContext(
          input.sessionId,
          tx,
        );

        return ticketRepository.create(
          {
            ticketCode,
            suggestedArea,
            summary: input.summary,
            contactName,
            contactInfo,
            consent: Boolean(input.consent),
            conversationId,
          },
          tx,
        );
      });

      // Dispatch notification outside the creation transaction
      try {
        await notificationService.notifyTicket({
          ticket: created,
          onAttempt: async ({ ok, error }) => {
            await ticketRepository.recordNotificationAttempt(created.id, { ok, error });
          },
        });
      } catch (err) {
        logger.error({ err, ticketCode: created.ticketCode }, 'Unexpected error notifying ticket');
      }

      return {
        ticketCode: created.ticketCode,
        status: created.status,
        createdAt: created.createdAt,
      };
    },

    async getPublicStatus(code) {
      const status = await ticketRepository.findPublicStatusByCode(code);
      if (!status) {
        throw new NotFoundError('No se encontró un ticket con ese código.');
      }
      return status;
    },

    async listAdmin(filters) {
      return ticketRepository.findAll(filters);
    },

    async getAdminDetail(id) {
      const ticket = await ticketRepository.findById(id);
      if (!ticket) {
        throw new NotFoundError('El ticket especificado no existe.');
      }
      const messages = await ticketRepository.findConversationMessages(ticket.conversationId);
      return { ticket, messages };
    },

    async updateAdmin(id, fields, actorId) {
      const updated = await ticketRepository.update(id, fields);
      if (!updated) {
        throw new NotFoundError('El ticket especificado no existe.');
      }

      await auditService.record({
        userId: actorId,
        action: 'ticket.update',
        entity: 'tickets',
        entityId: id,
        detail: {
          status: fields.status,
          assignedTo: fields.assignedTo !== undefined ? Boolean(fields.assignedTo) : undefined,
        },
      });

      return updated;
    },

    async resendNotification(id, actorId) {
      const ticket = await ticketRepository.findById(id);
      if (!ticket) {
        throw new NotFoundError('El ticket especificado no existe.');
      }

      const result = await notificationService.notifyTicket({
        ticket,
        singleAttempt: true,
        onAttempt: async ({ ok, error }) => {
          await ticketRepository.recordNotificationAttempt(ticket.id, { ok, error });
        },
      });

      await auditService.record({
        userId: actorId,
        action: 'ticket.notify_resend',
        entity: 'tickets',
        entityId: id,
        detail: { ok: result.ok },
      });

      const refreshed = await ticketRepository.findById(id);
      return { ok: result.ok, error: result.lastError, ticket: refreshed };
    },

    async exportCsv(filters) {
      const tickets = await ticketRepository.findAll(filters);
      const lines = [
        'Código,Área sugerida,Estado,Resumen,Responsable,Notificado,Intentos,Fecha creación,Fecha cierre',
      ];
      for (const t of tickets) {
        lines.push(
          [
            csvCell(t.ticketCode),
            csvCell(t.suggestedArea),
            csvCell(t.status),
            csvCell(t.summary),
            csvCell(t.assignedToName || ''),
            csvCell(t.notified ? 'Sí' : 'No'),
            csvCell(t.notifyAttempts),
            csvCell(t.createdAt),
            csvCell(t.closedAt || ''),
          ].join(','),
        );
      }
      return `\uFEFF${lines.join('\n')}\n`;
    },
  };
}
