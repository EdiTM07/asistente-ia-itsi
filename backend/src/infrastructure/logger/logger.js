import pino from 'pino';

/**
 * Creates a structured JSON logger with automatic redaction of sensitive fields.
 * @param {{ level?: string, nodeEnv?: string }} [options]
 * @returns {import('pino').Logger}
 */
export function createLogger({ level = 'info', nodeEnv = 'development' } = {}) {
  return pino({
    level: nodeEnv === 'test' ? 'silent' : level,
    base: { service: 'asistente-itsi-backend' },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'password',
        'token',
        'accessToken',
        'refreshToken',
        'contactInfo',
        'contactName',
        'email',
        '*.password',
        '*.token',
        '*.contactInfo',
      ],
      censor: '[REDACTED]',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}
