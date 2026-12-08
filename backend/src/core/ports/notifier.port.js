/**
 * Port contract for external notifications (e.g. webhook to n8n).
 *
 * @typedef {Object} NotifierSendOptions
 * @property {string} [url]
 * @property {string} [secret]
 * @property {number} [timeoutMs]
 *
 * @typedef {Object} NotifierResult
 * @property {boolean} ok
 * @property {number} [status]
 * @property {string} [error]
 *
 * @typedef {Object} Notifier
 * @property {(payload: Record<string, unknown>, options?: NotifierSendOptions) => Promise<NotifierResult>} send
 */

export {};
