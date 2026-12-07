import { ERROR_CODES } from '../../config/constants.js';

/**
 * @typedef {Object} ErrorDetail
 * @property {string} field
 * @property {string} issue
 */

/**
 * Base operational error with HTTP status and standard error code.
 */
export class AppError extends Error {
  /**
   * @param {Object} params
   * @param {string} params.code
   * @param {number} params.statusCode
   * @param {string} params.message
   * @param {ErrorDetail[]} [params.details]
   * @param {unknown} [params.cause]
   */
  constructor({ code, statusCode, message, details, cause }) {
    super(message, cause ? { cause } : undefined);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

export class ValidationError extends AppError {
  /**
   * @param {string} [message]
   * @param {ErrorDetail[]} [details]
   */
  constructor(message = 'Los datos enviados no son válidos.', details = []) {
    super({
      code: ERROR_CODES.VALIDATION_ERROR,
      statusCode: 400,
      message,
      details,
    });
  }
}

export class UnauthenticatedError extends AppError {
  /** @param {string} [message] */
  constructor(message = 'Se requiere iniciar sesión para acceder a este recurso.') {
    super({
      code: ERROR_CODES.UNAUTHENTICATED,
      statusCode: 401,
      message,
    });
  }
}

export class ForbiddenError extends AppError {
  /** @param {string} [message] */
  constructor(message = 'No tiene permisos para realizar esta acción.') {
    super({
      code: ERROR_CODES.FORBIDDEN,
      statusCode: 403,
      message,
    });
  }
}

export class NotFoundError extends AppError {
  /** @param {string} [message] */
  constructor(message = 'El recurso solicitado no existe.') {
    super({
      code: ERROR_CODES.NOT_FOUND,
      statusCode: 404,
      message,
    });
  }
}

export class ConflictError extends AppError {
  /** @param {string} [message] */
  constructor(message = 'Conflicto con el estado actual del recurso.') {
    super({
      code: ERROR_CODES.CONFLICT,
      statusCode: 409,
      message,
    });
  }
}

export class RateLimitedError extends AppError {
  /** @param {string} [message] */
  constructor(message = 'Demasiadas solicitudes. Intente nuevamente en unos minutos.') {
    super({
      code: ERROR_CODES.RATE_LIMITED,
      statusCode: 429,
      message,
    });
  }
}

export class UpstreamError extends AppError {
  /**
   * @param {string} [message]
   * @param {unknown} [cause]
   */
  constructor(
    message = 'Un servicio externo no se encuentra disponible temporalmente.',
    cause = undefined,
  ) {
    super({
      code: ERROR_CODES.UPSTREAM_UNAVAILABLE,
      statusCode: 503,
      message,
      cause,
    });
  }
}

export class InternalError extends AppError {
  /**
   * @param {string} [message]
   * @param {unknown} [cause]
   */
  constructor(message = 'Ocurrió un error interno en el servidor.', cause = undefined) {
    super({
      code: ERROR_CODES.INTERNAL,
      statusCode: 500,
      message,
      cause,
    });
  }
}
