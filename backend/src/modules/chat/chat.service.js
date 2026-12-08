import { NotFoundError, ValidationError } from '../../core/errors/index.js';
import { computeFinalConfidence, filterVerifiedSources } from '../../core/domain/confidence.js';
import { maskPii } from '../../shared/text/mask-pii.js';
import { buildChatUserPrompt, CHAT_RESPONSE_JSON_SCHEMA } from './chat.prompt.js';

const NO_CONTEXT_ANSWER = 'No encontré esa información en los documentos oficiales.';
const OUT_OF_SCOPE_ANSWER =
  'Solo puedo responder consultas sobre trámites administrativos del ITSI.';
const UPSTREAM_ERROR_ANSWER =
  'En este momento no pude procesar tu consulta con el servicio de IA. Puedes generar un ticket de atención para que el personal del instituto te ayude.';
const ALLOWED_AREAS = new Set(['Secretaría', 'Financiero', 'Otro']);

/**
 * Counts whitespace-separated words in a string.
 * @param {string} text
 * @returns {number}
 */
function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Creates the chat service implementing the full anti-hallucination RAG pipeline (section 9.1).
 * @param {{
 *   chatRepository: ReturnType<import('./chat.repository.js').createChatRepository>,
 *   retrievalService: { retrieve: (input: { queryText: string }) => Promise<{ chunks: any[], keyFacts: any[], topSimilarity: number, thresholdUsed: number }> },
 *   llmProvider: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   settingsService: { getAll: () => Promise<Record<string, unknown>> },
 *   logger: import('pino').Logger
 * }} deps
 */
export function createChatService({
  chatRepository,
  retrievalService,
  llmProvider,
  settingsService,
  logger,
}) {
  return {
    /**
     * Processes a user question through the RAG pipeline and persists both messages.
     * @param {{ sessionId: string, question: string, channel?: 'web'|'embed' }} input
     */
    async ask({ sessionId, question, channel = 'web' }) {
      const startedAt = Date.now();
      const settings = await settingsService.getAll();
      const maxQuestionChars = Number(settings.max_question_chars ?? 500);

      if (question.length > maxQuestionChars) {
        throw new ValidationError(
          `La pregunta no puede superar los ${maxQuestionChars} caracteres.`,
          [{ field: 'question', issue: `Máximo ${maxQuestionChars} caracteres` }],
        );
      }

      const maskedQuestion = maskPii(question);
      const conversation = await chatRepository.findOrCreateConversation({ sessionId, channel });
      const previousUserMsg = await chatRepository.findLastUserMessageContent(conversation.id);

      await chatRepository.insertMessage({
        conversationId: conversation.id,
        role: 'user',
        content: maskedQuestion,
      });

      const queryText =
        countWords(maskedQuestion) < 6 && previousUserMsg
          ? `${previousUserMsg} ${maskedQuestion}`
          : maskedQuestion;

      let retrieved;
      try {
        retrieved = await retrievalService.retrieve({ queryText });
      } catch (err) {
        logger.error({ err, conversationId: conversation.id }, 'Retrieval failed during chat');
        const saved = await chatRepository.insertMessage({
          conversationId: conversation.id,
          role: 'assistant',
          content: UPSTREAM_ERROR_ANSWER,
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
          responseMs: Date.now() - startedAt,
          llmCalled: false,
          meta: { reason: 'upstream_error', stage: 'retrieval' },
        });
        return {
          messageId: saved.id,
          answer: UPSTREAM_ERROR_ANSWER,
          sources: [],
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
        };
      }

      const { chunks, keyFacts, topSimilarity, thresholdUsed } = retrieved;

      // Anti-hallucination rule: without sufficient context, NEVER call the chat LLM
      if (chunks.length === 0 && keyFacts.length === 0) {
        const saved = await chatRepository.insertMessage({
          conversationId: conversation.id,
          role: 'assistant',
          content: NO_CONTEXT_ANSWER,
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
          responseMs: Date.now() - startedAt,
          topSimilarity,
          llmCalled: false,
          meta: { reason: 'no_context', thresholdUsed },
        });
        return {
          messageId: saved.id,
          answer: NO_CONTEXT_ANSWER,
          sources: [],
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
        };
      }

      const userPrompt = buildChatUserPrompt({ maskedQuestion, chunks, keyFacts });
      let llmResult;
      try {
        llmResult = await llmProvider.generateJson({
          systemPrompt: String(settings.system_prompt || ''),
          userPrompt,
          temperature: Number(settings.chat_temperature ?? 0.2),
          jsonSchema: CHAT_RESPONSE_JSON_SCHEMA,
        });
      } catch (err) {
        logger.error({ err, conversationId: conversation.id }, 'LLM call failed after resilience');
        const saved = await chatRepository.insertMessage({
          conversationId: conversation.id,
          role: 'assistant',
          content: UPSTREAM_ERROR_ANSWER,
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
          responseMs: Date.now() - startedAt,
          topSimilarity,
          llmCalled: true,
          meta: { reason: 'upstream_error', stage: 'llm', thresholdUsed },
        });
        return {
          messageId: saved.id,
          answer: UPSTREAM_ERROR_ANSWER,
          sources: [],
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
        };
      }

      const raw = llmResult.json || {};
      const responseMs = Date.now() - startedAt;
      const baseMetrics = {
        responseMs,
        modelUsed: llmResult.model,
        usedFallback: Boolean(llmResult.usedFallback),
        topSimilarity,
        llmCalled: true,
        tokensIn: llmResult.usage?.tokensIn ?? null,
        tokensOut: llmResult.usage?.tokensOut ?? null,
      };

      if (raw.outOfScope === true) {
        const saved = await chatRepository.insertMessage({
          conversationId: conversation.id,
          role: 'assistant',
          content: OUT_OF_SCOPE_ANSWER,
          confidence: 'baja',
          requiresHuman: false,
          suggestedArea: 'Otro',
          ...baseMetrics,
          meta: { reason: 'out_of_scope', thresholdUsed },
        });
        return {
          messageId: saved.id,
          answer: OUT_OF_SCOPE_ANSWER,
          sources: [],
          confidence: 'baja',
          requiresHuman: false,
          suggestedArea: 'Otro',
        };
      }

      const { verifiedChunkIds, verifiedSources } = filterVerifiedSources({
        sourceIds: raw.sourceIds,
        chunks,
        keyFacts,
      });

      // Server-side citation verification: no valid source => treat as no information
      if (verifiedSources.length === 0) {
        const saved = await chatRepository.insertMessage({
          conversationId: conversation.id,
          role: 'assistant',
          content: NO_CONTEXT_ANSWER,
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
          ...baseMetrics,
          meta: { reason: 'unverified_sources', thresholdUsed },
        });
        return {
          messageId: saved.id,
          answer: NO_CONTEXT_ANSWER,
          sources: [],
          confidence: 'baja',
          requiresHuman: true,
          suggestedArea: 'Otro',
        };
      }

      const confidence = computeFinalConfidence({
        modelConfidence: String(raw.confidence || 'baja'),
        topSimilarity,
        similarityThreshold: thresholdUsed,
        similarityHigh: Number(settings.similarity_high ?? 0.72),
      });

      const suggestedArea = ALLOWED_AREAS.has(String(raw.suggestedArea))
        ? String(raw.suggestedArea)
        : 'Otro';
      const requiresHuman = Boolean(raw.requiresHuman) || confidence === 'baja';
      const answer =
        typeof raw.answer === 'string' && raw.answer.trim() ? raw.answer.trim() : NO_CONTEXT_ANSWER;

      const saved = await chatRepository.insertMessage({
        conversationId: conversation.id,
        role: 'assistant',
        content: answer,
        sourceChunkIds: verifiedChunkIds,
        confidence,
        requiresHuman,
        suggestedArea,
        ...baseMetrics,
        meta: { thresholdUsed },
      });

      return {
        messageId: saved.id,
        answer,
        sources: verifiedSources,
        confidence,
        requiresHuman,
        suggestedArea,
      };
    },

    /**
     * Records a user helpfulness rating (`1` or `-1`) on an assistant message.
     * @param {string} messageId
     * @param {1|-1} rating
     */
    async rateMessage(messageId, rating) {
      const updated = await chatRepository.updateMessageRating(messageId, rating);
      if (!updated) {
        throw new NotFoundError('El mensaje especificado no existe.');
      }
      return { ok: true };
    },
  };
}
