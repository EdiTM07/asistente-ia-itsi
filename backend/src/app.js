import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { API_PREFIX } from './config/constants.js';
import { requestIdMiddleware } from './shared/http/middlewares/request-id.js';
import { notFoundMiddleware } from './shared/http/middlewares/not-found.js';
import { createErrorHandler } from './shared/http/middlewares/error-handler.js';

/**
 * Builds the Express application without binding a network port (for server & integration tests).
 * @param {ReturnType<import('./container.js').createContainer>} container
 * @returns {import('express').Express}
 */
export function createApp(container) {
  const { env, logger, modules } = container;
  const app = express();

  const allowedOrigins = new Set([
    ...(env.corsAllowedOrigins || []),
    ...(env.allowedEmbedOrigins || []),
  ]);

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.use(API_PREFIX, modules.system.router);
  app.use(API_PREFIX, modules.auth.router);
  app.use(API_PREFIX, modules.users.router);
  app.use(API_PREFIX, modules.suggestedQuestions.router);
  app.use(API_PREFIX, modules.settings.router);
  app.use(API_PREFIX, modules.bulkIngestion.router);
  app.use(API_PREFIX, modules.documents.router);
  app.use(API_PREFIX, modules.keyFacts.router);
  app.use(API_PREFIX, modules.chat.router);
  app.use(API_PREFIX, modules.tickets.router);
  app.use(API_PREFIX, modules.metrics.router);
  app.use(API_PREFIX, modules.reports.router);
  app.use(API_PREFIX, modules.audit.router);

  app.use(notFoundMiddleware);
  app.use(createErrorHandler(logger));

  return app;
}
