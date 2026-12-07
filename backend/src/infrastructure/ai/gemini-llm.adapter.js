import { UpstreamError } from '../../core/errors/index.js';
import { withRetry } from './resilience/with-retry.js';
import { fallbackChain } from './resilience/fallback-chain.js';

/**
 * Creates the Gemini LLM adapter implementing `LlmProvider` with retry and model fallback.
 * @param {{
 *   client: import('@google/genai').GoogleGenAI | null,
 *   primaryModel: string,
 *   fallbackModel?: string,
 *   logger?: import('pino').Logger,
 *   retryOptions?: { retries?: number, baseDelayMs?: number, timeoutMs?: number, sleep?: (ms: number) => Promise<void> }
 * }} deps
 * @returns {import('../../core/ports/llm-provider.port.js').LlmProvider}
 */
export function createGeminiLlmAdapter({
  client,
  primaryModel,
  fallbackModel,
  logger,
  retryOptions = {},
}) {
  const models = [primaryModel, fallbackModel].filter(
    (model, idx, arr) => Boolean(model) && arr.indexOf(model) === idx,
  );

  return {
    async generateJson({ systemPrompt, userPrompt, temperature, jsonSchema }) {
      if (!client) {
        throw new UpstreamError('La clave de API de IA (GEMINI_API_KEY) no está configurada.');
      }

      try {
        const { result, candidate, usedFallback } = await fallbackChain(
          models,
          (model) =>
            withRetry(
              () =>
                client.models.generateContent({
                  model,
                  contents: userPrompt,
                  config: {
                    systemInstruction: systemPrompt,
                    temperature,
                    responseMimeType: 'application/json',
                    responseJsonSchema: jsonSchema,
                  },
                }),
              {
                retries: 2,
                baseDelayMs: 400,
                timeoutMs: 20_000,
                ...retryOptions,
              },
            ),
          {
            onFallback(err, failedModel, nextModel) {
              if (logger) {
                logger.warn(
                  { failedModel, nextModel, err },
                  'Primary LLM model failed; switching to fallback model',
                );
              }
            },
          },
        );

        const rawText = typeof result?.text === 'string' ? result.text.trim() : '';
        if (!rawText) {
          throw new UpstreamError('El modelo de IA devolvió una respuesta vacía.');
        }

        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          throw new UpstreamError('El modelo de IA no devolvió un JSON válido.', parseErr);
        }

        const usageMeta = result.usageMetadata || {};
        return {
          json: parsed,
          model: candidate,
          usedFallback,
          usage: {
            tokensIn: usageMeta.promptTokenCount,
            tokensOut: usageMeta.candidatesTokenCount,
          },
        };
      } catch (err) {
        if (err instanceof UpstreamError) {
          throw err;
        }
        throw new UpstreamError('El servicio de IA no pudo completar la solicitud.', err);
      }
    },
  };
}
