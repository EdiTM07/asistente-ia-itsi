import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for the public chat endpoints (`/chat` and `/chat/:messageId/rating`).
 * @param {{ chatService: ReturnType<import('./chat.service.js').createChatService> }} deps
 */
export function createChatController({ chatService }) {
  return {
    async ask(req, res, next) {
      try {
        const result = await chatService.ask(req.validated.body);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async rate(req, res, next) {
      try {
        const result = await chatService.rateMessage(
          req.validated.params.messageId,
          req.validated.body.rating,
        );
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
