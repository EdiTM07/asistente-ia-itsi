/**
 * Typed HTTP/API error parsed from the backend section 8.1 error envelope.
 */
export class ApiError extends Error {
  /**
   * @param {Object} params
   * @param {number} params.status
   * @param {string} params.code
   * @param {string} params.message
   * @param {Array<{ field: string, issue: string }>} [params.details]
   * @param {string | null} [params.requestId]
   */
  constructor({ status, code, message, details = [], requestId = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}
