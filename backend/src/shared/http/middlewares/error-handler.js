import { ERROR_CODES } from '../../../config/constants.js';
import { AppError } from '../../../core/errors/index.js';
import { formatErrorBody } from '../responses.js';

/**
 * Creates the centralized Express error-handling middleware.
 * Formats all errors using the standard section 8.1 envelope and logs context without PII.
 * @param {import('pino').Logger} logger
 * @returns {import('express').ErrorRequestHandler}
 */
export function createErrorHandler(logger) {
  return (err, req, res, _next) => {
    const requestId = req.id || 'unknown';

    // Handle malformed JSON request bodies from express.json()
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      const body = formatErrorBody({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'El cuerpo de la solicitud no contiene JSON válido.',
        details: [{ field: 'body', issue: 'JSON malformado' }],
        requestId,
      });
      logger.warn({ requestId, method: req.method, path: req.originalUrl }, 'Malformed JSON body');
      return res.status(400).json(body);
    }

    if (err instanceof AppError) {
      const logPayload = {
        requestId,
        code: err.code,
        statusCode: err.statusCode,
        method: req.method,
        path: req.originalUrl,
        ...(err.cause ? { err: err.cause } : {}),
      };

      if (err.statusCode >= 500) {
        logger.error(logPayload, err.message);
      } else {
        logger.warn(logPayload, err.message);
      }

      const body = formatErrorBody({
        code: err.code,
        message: err.message,
        details: err.details,
        requestId,
      });
      return res.status(err.statusCode).json(body);
    }

    logger.error(
      {
        requestId,
        method: req.method,
        path: req.originalUrl,
        err,
      },
      'Unhandled application error',
    );

    const body = formatErrorBody({
      code: ERROR_CODES.INTERNAL,
      message: 'Ocurrió un error interno en el servidor.',
      requestId,
    });
    return res.status(500).json(body);
  };
}
