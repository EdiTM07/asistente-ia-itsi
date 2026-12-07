import { sendCreated, sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for the users module.
 * @param {{ userService: ReturnType<import('./user.service.js').createUserService> }} deps
 */
export function createUserController({ userService }) {
  return {
    async listUsers(_req, res, next) {
      try {
        const users = await userService.listUsers();
        return sendOk(res, { users });
      } catch (err) {
        return next(err);
      }
    },

    async createUser(req, res, next) {
      try {
        const user = await userService.createUser(req.validated.body, req.user.id);
        return sendCreated(res, { user });
      } catch (err) {
        return next(err);
      }
    },

    async updateUser(req, res, next) {
      try {
        const user = await userService.updateUser(
          req.validated.params.id,
          req.validated.body,
          req.user.id,
        );
        return sendOk(res, { user });
      } catch (err) {
        return next(err);
      }
    },
  };
}
