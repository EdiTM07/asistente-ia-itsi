import { EMBEDDING_DIMENSIONS } from '../../config/constants.js';
import { UpstreamError } from '../../core/errors/index.js';

/**
 * @typedef {Object} SystemHealthResult
 * @property {'ok'} status
 * @property {'ok'} db
 */

/**
 * @typedef {Object} SystemVerifyResult
 * @property {Record<string, number>} tables
 * @property {{ active: boolean, schema: string | null }} vectorExtension
 * @property {{ expected: number, sample: number | null }} vectorDimensions
 * @property {{ bucket: string, exists: boolean, isPrivate: boolean, fileSizeLimit: number | null }} storage
 */

/**
 * Creates the system service (business logic for health and database verification).
 * @param {{ systemRepository: ReturnType<import('./system.repository.js').createSystemRepository>, storageBucket: string }} deps
 */
export function createSystemService({ systemRepository, storageBucket }) {
  return {
    /**
     * Checks database availability and returns the health status.
     * @returns {Promise<SystemHealthResult>}
     */
    async getHealth() {
      try {
        const ok = await systemRepository.ping();
        if (!ok) {
          throw new UpstreamError('La base de datos no respondió correctamente.');
        }
        return { status: 'ok', db: 'ok' };
      } catch (err) {
        if (err instanceof UpstreamError) {
          throw err;
        }
        throw new UpstreamError('La base de datos no se encuentra disponible.', err);
      }
    },

    /**
     * Collects database verification metadata (row counts, pgvector status, Storage bucket).
     * @returns {Promise<SystemVerifyResult>}
     */
    async verifySystem() {
      try {
        const [tables, vectorExtension, sampleDims, bucketInfo] = await Promise.all([
          systemRepository.getTableCounts(),
          systemRepository.getVectorExtension(),
          systemRepository.getSampleVectorDims(),
          systemRepository.getStorageBucket(storageBucket),
        ]);

        return {
          tables,
          vectorExtension,
          vectorDimensions: {
            expected: EMBEDDING_DIMENSIONS,
            sample: sampleDims,
          },
          storage: {
            bucket: storageBucket,
            ...bucketInfo,
          },
        };
      } catch (err) {
        throw new UpstreamError('No se pudo completar la verificación del sistema.', err);
      }
    },
  };
}
