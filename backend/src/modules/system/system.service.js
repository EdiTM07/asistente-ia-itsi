import fs from 'node:fs/promises';
import path from 'node:path';
import { EMBEDDING_DIMENSIONS } from '../../config/constants.js';
import { UpstreamError } from '../../core/errors/index.js';

const DEFAULT_SEEDS_DIR = path.resolve(import.meta.dirname, '../../../seeds');

/**
 * Creates the system service (health, DB/Storage verification, and sample data load/clear).
 * @param {{
 *   systemRepository: ReturnType<import('./system.repository.js').createSystemRepository>,
 *   storageBucket: string,
 *   documentsService?: { uploadSingle: (input: object) => Promise<object>, remove: (id: string, actorId: string | null) => Promise<void> },
 *   keyFactsService?: { importCsv: (input: object) => Promise<{ importedCount: number }> },
 *   settingsService?: { update: (partial: Record<string, unknown>, actorId: string | null) => Promise<unknown> },
 *   auditService?: { record: (entry: object) => Promise<void> },
 *   seedsDir?: string
 * }} deps
 */
export function createSystemService({
  systemRepository,
  storageBucket,
  documentsService,
  keyFactsService,
  settingsService,
  auditService,
  seedsDir = DEFAULT_SEEDS_DIR,
}) {
  return {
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

    /**
     * Loads sample Markdown documents + sample-key-facts.csv (`is_sample = true`)
     * and enables `show_demo_notice = true`.
     * @param {string | null} actorId
     */
    async loadSampleData(actorId) {
      const sampleDocsDir = path.join(seedsDir, 'sample-documents');
      const entries = (await fs.readdir(sampleDocsDir)).filter((f) => f.endsWith('.md')).sort();

      let uploaded = 0;
      let omitted = 0;
      let chunksCreated = 0;

      for (const fileName of entries) {
        const buffer = await fs.readFile(path.join(sampleDocsDir, fileName));
        const res = await documentsService.uploadSingle({
          file: { originalname: fileName, buffer, mimetype: 'text/markdown' },
          isSample: true,
          actorId,
        });
        if (res.status === 'omitido') {
          omitted += 1;
        } else if (res.status === 'listo') {
          uploaded += 1;
          chunksCreated += res.chunksCreated ?? 0;
        }
      }

      // Replace existing sample key facts to stay idempotent
      await systemRepository.deleteSampleKeyFacts();
      const csvPath = path.join(seedsDir, 'sample-key-facts.csv');
      const csvBuffer = await fs.readFile(csvPath);
      const { importedCount } = await keyFactsService.importCsv({
        csvBuffer,
        isSample: true,
        actorId,
      });

      await settingsService.update({ show_demo_notice: true }, actorId);

      if (auditService) {
        await auditService.record({
          userId: actorId,
          action: 'system.load_sample_data',
          entity: 'system',
          detail: { uploaded, omitted, chunksCreated, keyFactsImported: importedCount },
        });
      }

      return {
        uploaded,
        omitted,
        chunksCreated,
        keyFactsImported: importedCount,
        showDemoNotice: true,
      };
    },

    /**
     * Deletes all `is_sample = true` documents (BD + Storage) and key facts,
     * and sets `show_demo_notice = false`.
     * @param {string | null} actorId
     */
    async clearSampleData(actorId) {
      const sampleDocIds = await systemRepository.findSampleDocumentIds();
      for (const docId of sampleDocIds) {
        await documentsService.remove(docId, actorId);
      }

      const deletedKeyFacts = await systemRepository.deleteSampleKeyFacts();
      await settingsService.update({ show_demo_notice: false }, actorId);

      if (auditService) {
        await auditService.record({
          userId: actorId,
          action: 'system.clear_sample_data',
          entity: 'system',
          detail: { deletedDocuments: sampleDocIds.length, deletedKeyFacts },
        });
      }

      return {
        deletedDocuments: sampleDocIds.length,
        deletedKeyFacts,
        showDemoNotice: false,
      };
    },
  };
}
