import { sendCreated, sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for public and admin ticket endpoints.
 * @param {{ ticketService: ReturnType<import('./ticket.service.js').createTicketService> }} deps
 */
export function createTicketController({ ticketService }) {
  return {
    async createPublic(req, res, next) {
      try {
        const result = await ticketService.createPublicTicket(req.validated.body);
        return sendCreated(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async getPublicStatus(req, res, next) {
      try {
        const result = await ticketService.getPublicStatus(req.validated.params.code);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async listAdmin(req, res, next) {
      try {
        const tickets = await ticketService.listAdmin(req.validated.query);
        return sendOk(res, { tickets });
      } catch (err) {
        return next(err);
      }
    },

    async getAdminDetail(req, res, next) {
      try {
        const detail = await ticketService.getAdminDetail(req.validated.params.id);
        return sendOk(res, detail);
      } catch (err) {
        return next(err);
      }
    },

    async updateAdmin(req, res, next) {
      try {
        const ticket = await ticketService.updateAdmin(
          req.validated.params.id,
          req.validated.body,
          req.user.id,
        );
        return sendOk(res, { ticket });
      } catch (err) {
        return next(err);
      }
    },

    async resendNotification(req, res, next) {
      try {
        const result = await ticketService.resendNotification(req.validated.params.id, req.user.id);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async exportCsv(req, res, next) {
      try {
        const csv = await ticketService.exportCsv(req.validated.query);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="tickets-itsi.csv"');
        return res.status(200).send(csv);
      } catch (err) {
        return next(err);
      }
    },
  };
}
