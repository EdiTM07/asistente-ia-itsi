import { ValidationError } from '../../../core/errors/index.js';

/**
 * Maps Zod issues to the standard `{ field, issue }` error detail format.
 * @param {import('zod').ZodIssue[]} issues
 * @returns {Array<{ field: string, issue: string }>}
 */
function mapZodIssues(issues) {
  return issues.map((item) => ({
    field: item.path.length > 0 ? item.path.join('.') : 'input',
    issue: item.message,
  }));
}

/**
 * Express middleware factory that validates `body`, `query`, and/or `params`
 * using Zod schemas and attaches the parsed data to `req.validated`.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 * @returns {import('express').RequestHandler}
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const details = [];
    const validated = {};

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }
      const result = schema.safeParse(req[part]);
      if (!result.success) {
        details.push(...mapZodIssues(result.error.issues));
      } else {
        validated[part] = result.data;
      }
    }

    if (details.length > 0) {
      return next(new ValidationError('Los datos enviados no son válidos.', details));
    }

    req.validated = validated;
    return next();
  };
}
