/**
 * Sends a 200 OK JSON response.
 * @param {import('express').Response} res
 * @param {unknown} payload
 * @returns {import('express').Response}
 */
export function sendOk(res, payload) {
  return res.status(200).json(payload);
}

/**
 * Sends a 201 Created JSON response.
 * @param {import('express').Response} res
 * @param {unknown} payload
 * @returns {import('express').Response}
 */
export function sendCreated(res, payload) {
  return res.status(201).json(payload);
}

/**
 * Sends a 204 No Content response.
 * @param {import('express').Response} res
 * @returns {import('express').Response}
 */
export function sendNoContent(res) {
  return res.status(204).end();
}

/**
 * Builds the standard API error envelope (section 8.1 of ROADMAP.md).
 * @param {Object} params
 * @param {string} params.code
 * @param {string} params.message
 * @param {Array<{ field: string, issue: string }>} [params.details]
 * @param {string} params.requestId
 * @returns {{ error: { code: string, message: string, details?: Array<{ field: string, issue: string }>, requestId: string } }}
 */
export function formatErrorBody({ code, message, details, requestId }) {
  const error = {
    code,
    message,
    requestId,
  };
  if (Array.isArray(details) && details.length > 0) {
    error.details = details;
  }
  return { error };
}
