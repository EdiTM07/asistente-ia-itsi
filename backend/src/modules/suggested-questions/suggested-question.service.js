import { NotFoundError } from '../../core/errors/index.js';

export const DEFAULT_SUGGESTED_QUESTIONS = Object.freeze([
  { text: '¿Cuáles son los requisitos para la matrícula ordinaria?', position: 1 },
  { text: '¿Cómo solicito un certificado de matrícula?', position: 2 },
  { text: '¿Cuáles son las fechas y plazos del calendario académico?', position: 3 },
  { text: '¿Qué formas de pago y aranceles están vigentes?', position: 4 },
]);

/**
 * Creates the service for managing suggested questions.
 * @param {{
 *   suggestedQuestionRepository: ReturnType<import('./suggested-question.repository.js').createSuggestedQuestionRepository>,
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createSuggestedQuestionService({ suggestedQuestionRepository, auditService }) {
  let defaultsChecked = false;

  return {
    async ensureDefaults() {
      if (defaultsChecked) {
        return;
      }
      await suggestedQuestionRepository.seedDefaultsIfEmpty(DEFAULT_SUGGESTED_QUESTIONS);
      defaultsChecked = true;
    },

    async listAll() {
      await this.ensureDefaults();
      return suggestedQuestionRepository.findAll();
    },

    async listActive() {
      await this.ensureDefaults();
      return suggestedQuestionRepository.findActive();
    },

    async create(input, actorId) {
      defaultsChecked = true;
      const created = await suggestedQuestionRepository.create(input);
      await auditService.record({
        userId: actorId,
        action: 'suggested_question.create',
        entity: 'suggested_questions',
        entityId: created.id,
      });
      return created;
    },

    async update(id, input, actorId) {
      const updated = await suggestedQuestionRepository.update(id, input);
      if (!updated) {
        throw new NotFoundError('La pregunta sugerida no existe.');
      }
      await auditService.record({
        userId: actorId,
        action: 'suggested_question.update',
        entity: 'suggested_questions',
        entityId: id,
      });
      return updated;
    },

    async remove(id, actorId) {
      defaultsChecked = true;
      const deleted = await suggestedQuestionRepository.remove(id);
      if (!deleted) {
        throw new NotFoundError('La pregunta sugerida no existe.');
      }
      await auditService.record({
        userId: actorId,
        action: 'suggested_question.delete',
        entity: 'suggested_questions',
        entityId: id,
      });
    },
  };
}
