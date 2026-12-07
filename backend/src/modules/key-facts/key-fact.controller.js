import { ValidationError } from '../../core/errors/index.js';
import { sendCreated, sendNoContent, sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for key-facts management and CSV import.
 * @param {{ keyFactService: ReturnType<import('./key-fact.service.js').createKeyFactService> }} deps
 */
export function createKeyFactController({ keyFactService }) {
  return {
    async list(_req, res, next) {
      try {
        const keyFacts = await keyFactService.list();
        return sendOk(res, { keyFacts });
      } catch (err) {
        return next(err);
      }
    },

    async create(req, res, next) {
      try {
        const keyFact = await keyFactService.create(req.validated.body, req.user.id);
        return sendCreated(res, { keyFact });
      } catch (err) {
        return next(err);
      }
    },

    async update(req, res, next) {
      try {
        const keyFact = await keyFactService.update(
          req.validated.params.id,
          req.validated.body,
          req.user.id,
        );
        return sendOk(res, { keyFact });
      } catch (err) {
        return next(err);
      }
    },

    async remove(req, res, next) {
      try {
        await keyFactService.remove(req.validated.params.id, req.user.id);
        return sendNoContent(res);
      } catch (err) {
        return next(err);
      }
    },

    async importCsv(req, res, next) {
      try {
        const csvBuffer = req.file?.buffer ?? req.body?.csv;
        if (!csvBuffer) {
          throw new ValidationError('Debe enviar un archivo CSV de datos clave.', [
            { field: 'file', issue: 'Archivo CSV requerido' },
          ]);
        }
        const result = await keyFactService.importCsv({
          csvBuffer,
          actorId: req.user.id,
        });
        return sendCreated(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
