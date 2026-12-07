import { createLogger } from './infrastructure/logger/logger.js';
import { createDbPool } from './infrastructure/db/pool.js';
import { createSupabaseClients } from './infrastructure/supabase/supabase-admin.client.js';
import { createSupabaseIdentityAdapter } from './infrastructure/supabase/supabase-identity.adapter.js';
import { createGeminiClient } from './infrastructure/ai/gemini.client.js';
import { createGeminiLlmAdapter } from './infrastructure/ai/gemini-llm.adapter.js';
import { createGeminiEmbeddingAdapter } from './infrastructure/ai/gemini-embedding.adapter.js';
import { createAuthGuard } from './shared/http/middlewares/auth-guard.js';
import { requireRole } from './shared/http/middlewares/role-guard.js';
import { csrfGuard } from './shared/http/middlewares/csrf-guard.js';
import { createLoginRateLimiter } from './shared/http/middlewares/rate-limiters.js';
import { createAuditModule } from './modules/audit/index.js';
import { createUsersModule } from './modules/users/index.js';
import { createAuthModule } from './modules/auth/index.js';
import { createSuggestedQuestionsModule } from './modules/suggested-questions/index.js';
import { createSettingsModule } from './modules/settings/index.js';
import { createSystemModule } from './modules/system/index.js';

/**
 * Single composition root: wires infrastructure, adapters, guards, and feature modules.
 * @param {{
 *   env: import('./config/env.js').AppEnv,
 *   db?: import('pg').Pool,
 *   logger?: import('pino').Logger,
 *   identityProvider?: import('./core/ports/identity-provider.port.js').IdentityProvider,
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
  llmProvider,
  embeddingProvider,
  loginRateLimiter,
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

  const resolvedIdentityProvider =
    identityProvider ||
    (() => {
      const supabase = createSupabaseClients({
        supabaseUrl: env.supabaseUrl,
        supabasePublishableKey: env.supabasePublishableKey,
        supabaseSecretKey: env.supabaseSecretKey,
      });
      return createSupabaseIdentityAdapter({
        adminClient: supabase.admin,
        authClient: supabase.auth,
        logger: resolvedLogger,
      });
    })();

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

  const resolvedLoginRateLimiter = loginRateLimiter || createLoginRateLimiter();

  const auditModule = createAuditModule({
    db: resolvedDb,
    logger: resolvedLogger,
  });

  /** @type {{ authGuard?: import('express').RequestHandler }} */
  const guardHolder = {};
  const lazyAuthGuard = (req, res, next) => guardHolder.authGuard(req, res, next);
  const adminOnlyMiddlewares = [lazyAuthGuard, requireRole('admin'), csrfGuard];
  const staffOrAdminMiddlewares = [lazyAuthGuard, requireRole('admin', 'staff'), csrfGuard];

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

  const settingsModule = createSettingsModule({
    db: resolvedDb,
    suggestedQuestionsService: suggestedQuestionsModule.service,
    llmProvider: resolvedLlmProvider,
    embeddingProvider: resolvedEmbeddingProvider,
    auditService: auditModule.service,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  const systemModule = createSystemModule({
    db: resolvedDb,
    storageBucket: env.storageBucket,
    adminMiddlewares: adminOnlyMiddlewares,
  });

  return {
    env,
    logger: resolvedLogger,
    db: resolvedDb,
    identityProvider: resolvedIdentityProvider,
    llmProvider: resolvedLlmProvider,
    embeddingProvider: resolvedEmbeddingProvider,
    loginRateLimiter: resolvedLoginRateLimiter,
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
      system: systemModule,
    },
    async close() {
      await resolvedDb.end();
    },
  };
}
