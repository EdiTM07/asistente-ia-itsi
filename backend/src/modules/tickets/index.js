import { createTicketRepository } from './ticket.repository.js';
import { createTicketService } from './ticket.service.js';
import { createTicketController } from './ticket.controller.js';
import { createTicketRouter } from './ticket.routes.js';

/**
 * Public factory for the `tickets` module.
 * @param {{
 *   db: import('pg').Pool,
 *   notificationService: ReturnType<import('../notifications/index.js').createNotificationsModule>['service'],
 *   runInTransaction: <T>(fn: (tx: import('pg').PoolClient) => Promise<T>) => Promise<T>,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   logger: import('pino').Logger,
 *   staffOrAdminMiddlewares?: import('express').RequestHandler[],
 *   ticketRateLimiterMiddleware?: import('express').RequestHandler
 * }} deps
 */
export function createTicketsModule({
  db,
  notificationService,
  runInTransaction,
  auditService,
  logger,
  staffOrAdminMiddlewares = [],
  ticketRateLimiterMiddleware,
}) {
  const ticketRepository = createTicketRepository({ db });
  const service = createTicketService({
    ticketRepository,
    notificationService,
    runInTransaction,
    auditService,
    logger,
  });
  const controller = createTicketController({ ticketService: service });
  const router = createTicketRouter({
    ticketController: controller,
    staffOrAdminMiddlewares,
    ticketRateLimiterMiddleware,
  });

  return { router, service };
}
