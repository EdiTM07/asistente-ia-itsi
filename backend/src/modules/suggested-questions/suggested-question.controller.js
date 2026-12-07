import { sendCreated, sendNoContent, sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for suggested questions management.
 * @param {{ suggestedQuestionService: ReturnType<import('./suggested-question.service.js').createSuggestedQuestionService> }} deps
 */
export function createSuggestedQuestionController({ suggestedQuestionService }) {
  return {
    async list(_req, res, next) {
      try {
        const questions = await suggestedQuestionService.listAll();
        return sendOk(res, { questions });
      } catch (err) {
        return next(err);
      }
    },

    async create(req, res, next) {
      try {
        const question = await suggestedQuestionService.create(req.validated.body, req.user.id);
        return sendCreated(res, { question });
      } catch (err) {
        return next(err);
      }
    },

    async update(req, res, next) {
      try {
        const question = await suggestedQuestionService.update(
          req.validated.params.id,
          req.validated.body,
          req.user.id,
        );
        return sendOk(res, { question });
      } catch (err) {
        return next(err);
      }
    },

    async remove(req, res, next) {
      try {
        await suggestedQuestionService.remove(req.validated.params.id, req.user.id);
        return sendNoContent(res);
      } catch (err) {
        return next(err);
      }
    },
  };
}
