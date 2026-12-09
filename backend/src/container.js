import { createLogger } from './infrastructure/logger/logger.js';
import { createDbPool } from './infrastructure/db/pool.js';
import { withTransaction } from './infrastructure/db/transaction.js';
import { createSupabaseClients } from './infrastructure/supabase/supabase-admin.client.js';
import { createSupabaseIdentityAdapter } from './infrastructure/supabase/supabase-identity.adapter.js';
import { createSupabaseStorageAdapter } from './infrastructure/supabase/supabase-storage.adapter.js';
import { createGeminiClient } from './infrastructure/ai/gemini.client.js';
import { createGeminiLlmAdapter } from './infrastructure/ai/gemini-llm.adapter.js';
import { createGeminiEmbeddingAdapter } from './infrastructure/ai/gemini-embedding.adapter.js';
import { createWebhookNotifierAdapter } from './infrastructure/notifications/webhook-notifier.adapter.js';
import { createSequentialJobQueue } from './infrastructure/queue/sequential-job-queue.js';
import { createAuthGuard } from './shared/http/middlewares/auth-guard.js';
import { requireRole } from './shared/http/middlewares/role-guard.js';
import { csrfGuard } from './shared/http/middlewares/csrf-guard.js';
import {
  createChatRateLimiter,
  createLoginRateLimiter,
} from './shared/http/middlewares/rate-limiters.js';
import { createAuditModule } from './modules/audit/index.js';
import { createUsersModule } from './modules/users/index.js';
import { createAuthModule } from './modules/auth/index.js';
import { createSuggestedQuestionsModule } from './modules/suggested-questions/index.js';
import { createSettingsModule } from './modules/settings/index.js';
import { createIngestionModule } from './modules/ingestion/index.js';
import { createDocumentsModule } from './modules/documents/index.js';
import { createKeyFactsModule } from './modules/key-facts/index.js';
import { createRetrievalModule } from './modules/retrieval/index.js';
import { createChatModule } from './modules/chat/index.js';
import { createNotificationsModule } from './modules/notifications/index.js';
import { createTicketsModule } from './modules/tickets/index.js';
import { createMetricsModule } from './modules/metrics/index.js';
import { createReportsModule } from './modules/reports/index.js';
import { createSystemModule } from './modules/system/index.js';

/**
 * Single composition root: wires infrastructure, adapters, guards, and feature modules.
 * @param {{
 *   env: import('./config/env.js').AppEnv,
 *   db?: import('pg').Pool,
 *   logger?: import('pino').Logger,
 *   identityProvider?: import('./core/ports/identity-provider.port.js').IdentityProvider,
 *   fileStorage?: import('./core/ports/file-storage.port.js').FileStorage,
 *   llmProvider?: import('./core/ports/llm-provider.port.js').LlmProvider,
 *   embeddingProvider?: import('./core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   loginRateLimiter?: ReturnType<typeof createLoginRateLimiter>
 * }} deps
 */
export function createContainer({
  env,
  db,
  logger,
  identityProvider,
  fileStorage,
  llmProvider,
  embeddingProvider,
  notifier,
  loginRateLimiter,
  notificationRetryOptions,
}) {
  const resolvedLogger =
    logger ||
    createLogger({
      level: env.logLevel,
      nodeEnv: env.nodeEnv,
    });

  const resolvedDb =
    db ||
    createDbPool({
      databaseUrl: env.databaseUrl,
      max: env.dbPoolMax,
      logger: resolvedLogger,
    });

  const supabaseClients =
    !identityProvider || !fileStorage
      ? createSupabaseClients({
          supabaseUrl: env.supabaseUrl,
          supabasePublishableKey: env.supabasePublishableKey,
          supabaseSecretKey: env.supabaseSecretKey,
        })
      : null;

  const resolvedIdentityProvider =
    identityProvider ||
    createSupabaseIdentityAdapter({
      adminClient: supabaseClients.admin,
      authClient: supabaseClients.auth,
      logger: resolvedLogger,
    });

  const resolvedFileStorage =
    fileStorage ||
    createSupabaseStorageAdapter({
      adminClient: supabaseClients.admin,
      bucketName: env.storageBucket,
    });

  const geminiClient =
    !llmProvider || !embeddingProvider ? createGeminiClient({ apiKey: env.geminiApiKey }) : null;

  const resolvedLlmProvider =
    llmProvider ||
    createGeminiLlmAdapter({
      client: geminiClient,
      primaryModel: env.geminiChatModel,
      fallbackModel: env.geminiFallbackModel,
      logger: resolvedLogger,
    });

  const resolvedEmbeddingProvider =
    embeddingProvider ||
    createGeminiEmbeddingAdapter({
      client: geminiClient,
      modelName: env.geminiEmbedModel,
      dimensions: env.embeddingDimensions,
    });

  const resolvedNotifier =
    notifier ||
    createWebhookNotifierAdapter({
      defaultUrl: env.n8nWebhookUrl,
      defaultSecret: env.n8nWebhookSecret,
    });

  const resolvedLoginRateLimiter = loginRateLimiter || createLoginRateLimiter();
  const jobQueue = createSequentialJobQueue({ logger: resolvedLogger });
  const runInTransaction = (callback) => withTransaction(resolvedDb, callback);

  /** @type {{ authGuard?: import('express').RequestHandler }} */
  const guardHolder = {};
  const lazyAuthGuard = (req, res, next) => guardHolder.authGuard(req, res, next);
  const adminOnlyMiddlewares = [lazyAuthGuard, requireRole('admin'), csrfGuard];
  const staffOrAdminMiddlewares = [lazyAuthGuard, requireRole('admin', 'staff'), csrfGuard];

  const auditModule = createAuditModule({
    db: resolvedDb,
    logger: resolvedLogger,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  const usersModule = createUsersModule({
    db: resolvedDb,
    identityProvider: resolvedIdentityProvider,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  guardHolder.authGuard = createAuthGuard({
    identityProvider: resolvedIdentityProvider,
    usersService: usersModule.service,
    env,
  });

  const authModule = createAuthModule({
    identityProvider: resolvedIdentityProvider,
    usersService: usersModule.service,
    auditService: auditModule.service,
    authGuard: guardHolder.authGuard,
    loginRateLimiter: resolvedLoginRateLimiter,
    env,
  });

  const suggestedQuestionsModule = createSuggestedQuestionsModule({
    db: resolvedDb,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  /** @type {{ sendTestNotification?: () => Promise<object> }} */
  const notificationHolder = {};

  const settingsModule = createSettingsModule({
    db: resolvedDb,
    suggestedQuestionsService: suggestedQuestionsModule.service,
    llmProvider: resolvedLlmProvider,
    embeddingProvider: resolvedEmbeddingProvider,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
    testWebhook: () => notificationHolder.sendTestNotification(),
    aiInfo: {
      chatModel: env.geminiChatModel || 'No configurado',
      fallbackModel: env.geminiFallbackModel || 'No configurado',
      embedModel: env.geminiEmbedModel || 'gemini-embedding-001',
      embeddingDimensions: env.embeddingDimensions || 768,
      configured: Boolean(env.geminiApiKey),
    },
  });

  const notificationsModule = createNotificationsModule({
    notifier: resolvedNotifier,
    settingsService: settingsModule.service,
    logger: resolvedLogger,
    defaultWebhookUrl: env.n8nWebhookUrl,
    defaultWebhookSecret: env.n8nWebhookSecret,
    ...(notificationRetryOptions || {}),
  });
  notificationHolder.sendTestNotification = () =>
    notificationsModule.service.sendTestNotification();

  const ticketsModule = createTicketsModule({
    db: resolvedDb,
    notificationService: notificationsModule.service,
    runInTransaction,
    auditService: auditModule.service,
    logger: resolvedLogger,
    staffOrAdminMiddlewares,
  });

  const ingestionModule = createIngestionModule({
    embeddingProvider: resolvedEmbeddingProvider,
    llmProvider: resolvedLlmProvider,
  });

  const documentsModule = createDocumentsModule({
    db: resolvedDb,
    ingestionService: ingestionModule.service,
    fileStorage: resolvedFileStorage,
    runInTransaction,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
    maxUploadMb: env.maxUploadMb,
  });

  const bulkIngestionModule = ingestionModule.createBulk({
    db: resolvedDb,
    documentsService: documentsModule.service,
    fileStorage: resolvedFileStorage,
    jobQueue,
    auditService: auditModule.service,
    logger: resolvedLogger,
    adminMiddlewares: adminOnlyMiddlewares,
    maxUploadMb: env.maxUploadMb,
  });

  const keyFactsModule = createKeyFactsModule({
    db: resolvedDb,
    embeddingProvider: resolvedEmbeddingProvider,
    ingestionService: ingestionModule.service,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
    maxUploadMb: env.maxUploadMb,
  });

  const retrievalModule = createRetrievalModule({
    db: resolvedDb,
    embeddingProvider: resolvedEmbeddingProvider,
    settingsService: settingsModule.service,
  });

  const chatRateLimiter = createChatRateLimiter({
    getLimit: async () => Number(await settingsModule.service.get('rate_limit_chat_per_window')),
  });

  const chatModule = createChatModule({
    db: resolvedDb,
    retrievalService: retrievalModule.service,
    llmProvider: resolvedLlmProvider,
    settingsService: settingsModule.service,
    chatRateLimiterMiddleware: chatRateLimiter.middleware,
    logger: resolvedLogger,
  });

  const metricsModule = createMetricsModule({
    db: resolvedDb,
    auditService: auditModule.service,
    staffOrAdminMiddlewares,
  });

  const reportsModule = createReportsModule({
    db: resolvedDb,
    settingsService: settingsModule.service,
    llmProvider: resolvedLlmProvider,
    auditService: auditModule.service,
    staffOrAdminMiddlewares,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  const systemModule = createSystemModule({
    db: resolvedDb,
    storageBucket: env.storageBucket,
    documentsService: documentsModule.service,
    keyFactsService: keyFactsModule.service,
    settingsService: settingsModule.service,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  return {
    env,
    logger: resolvedLogger,
    db: resolvedDb,
    identityProvider: resolvedIdentityProvider,
    fileStorage: resolvedFileStorage,
    llmProvider: resolvedLlmProvider,
    embeddingProvider: resolvedEmbeddingProvider,
    notifier: resolvedNotifier,
    loginRateLimiter: resolvedLoginRateLimiter,
    chatRateLimiter,
    jobQueue,
    guards: {
      authGuard: guardHolder.authGuard,
      adminOnlyMiddlewares,
      staffOrAdminMiddlewares,
    },
    modules: {
      audit: auditModule,
      users: usersModule,
      auth: authModule,
      suggestedQuestions: suggestedQuestionsModule,
      settings: settingsModule,
      ingestion: ingestionModule,
      bulkIngestion: bulkIngestionModule,
      documents: documentsModule,
      keyFacts: keyFactsModule,
      retrieval: retrievalModule,
      chat: chatModule,
      notifications: notificationsModule,
      tickets: ticketsModule,
      metrics: metricsModule,
      reports: reportsModule,
      system: systemModule,
    },
    async close() {
      await jobQueue.waitForIdle();
      await resolvedDb.end();
    },
  };
}
