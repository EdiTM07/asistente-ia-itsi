import { createHash } from 'node:crypto';

/**
 * Computes the hexadecimal SHA-256 hash of a Buffer.
 * @param {Buffer} buffer
 * @returns {string}
 */
export function hashFileBuffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}
