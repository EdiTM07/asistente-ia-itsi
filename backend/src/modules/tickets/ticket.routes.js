import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import {
  createTicketBodySchema,
  listTicketsQuerySchema,
  ticketCodeParamsSchema,
  ticketIdParamsSchema,
  updateTicketBodySchema,
} from './ticket.schemas.js';

/**
 * Defines public and staff/admin routes for tickets.
 * @param {{
 *   ticketController: ReturnType<import('./ticket.controller.js').createTicketController>,
 *   staffOrAdminMiddlewares: import('express').RequestHandler[],
 *   ticketRateLimiterMiddleware?: import('express').RequestHandler
 * }} deps
 */
export function createTicketRouter({
  ticketController,
  staffOrAdminMiddlewares,
  ticketRateLimiterMiddleware = (_req, _res, next) => next(),
}) {
  const router = Router();

  // Public routes
  router.post(
    '/tickets',
    ticketRateLimiterMiddleware,
    validate({ body: createTicketBodySchema }),
    ticketController.createPublic,
  );
  router.get(
    '/tickets/:code/status',
    validate({ params: ticketCodeParamsSchema }),
    ticketController.getPublicStatus,
  );

  // Staff & Admin routes
  router.get(
    '/admin/tickets',
    ...staffOrAdminMiddlewares,
    validate({ query: listTicketsQuerySchema }),
    ticketController.listAdmin,
  );
  router.get(
    '/admin/tickets/export.csv',
    ...staffOrAdminMiddlewares,
    validate({ query: listTicketsQuerySchema }),
    ticketController.exportCsv,
  );
  router.get(
    '/admin/tickets/:id',
    ...staffOrAdminMiddlewares,
    validate({ params: ticketIdParamsSchema }),
    ticketController.getAdminDetail,
  );
  router.patch(
    '/admin/tickets/:id',
    ...staffOrAdminMiddlewares,
    validate({ params: ticketIdParamsSchema, body: updateTicketBodySchema }),
    ticketController.updateAdmin,
  );
  router.post(
    '/admin/tickets/:id/notify',
    ...staffOrAdminMiddlewares,
    validate({ params: ticketIdParamsSchema }),
    ticketController.resendNotification,
  );

  return router;
}
