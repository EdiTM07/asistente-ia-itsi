import { z } from 'zod';

export const batchIdParamsSchema = z.object({
  batchId: z.string().uuid('El identificador del lote no es un UUID válido.'),
});

/**
 * Safely parses optional JSON `metadataByFile` sent in multipart body.
 * @param {unknown} raw
 * @returns {Record<string, Record<string, unknown>>}
 */
export function parseMetadataByFile(raw) {
  if (!raw) {
    return {};
  }
  if (typeof raw === 'object') {
    return /** @type {Record<string, Record<string, unknown>>} */ (raw);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}
