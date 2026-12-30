import { randomUUID } from 'node:crypto';
import { NotFoundError, ValidationError } from '../../core/errors/index.js';
import { hashFileBuffer } from '../../shared/crypto/hash-file.js';
import { sanitizeFileName } from '../../shared/http/middlewares/upload.js';
import { validateManifest } from './manifest.validator.js';

/**
 * Escapes a single CSV cell value.
 * @param {unknown} value
 * @returns {string}
 */
function csvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Summarizes item counts by terminal/pending status.
 * @param {Array<{ status: string }>} items
 */
function summarizeItems(items) {
  const summary = { ready: 0, omitted: 0, error: 0, pending: 0 };
  for (const item of items) {
    if (item.status === 'listo') summary.ready += 1;
    else if (item.status === 'omitido') summary.omitted += 1;
    else if (item.status === 'error') summary.error += 1;
    else summary.pending += 1;
  }
  return summary;
}

/**
 * Creates the bulk ingestion service handling preview, sequential batch processing,
 * CSV reporting, retry-failed, and startup recovery of interrupted batches.
 * @param {{
 *   bulkRepository: ReturnType<import('./bulk.repository.js').createBulkRepository>,
 *   ingestionService: ReturnType<import('./ingestion.service.js').createIngestionService>,
 *   documentsService: { uploadSingle: (input: object) => Promise<object> },
 *   fileStorage: import('../../core/ports/file-storage.port.js').FileStorage,
 *   jobQueue: { enqueue: (name: string, run: () => Promise<void>) => void },
 *   auditService: { record: (entry: object) => Promise<void> },
 *   logger: import('pino').Logger
 * }} deps
 */
export function createBulkService({
  bulkRepository,
  ingestionService,
  documentsService,
  fileStorage,
  jobQueue,
  auditService,
  logger,
}) {
  /**
   * Resolves per-file metadata merging form overrides > manifest row.
   * @param {string} fileName
   * @param {Map<string, { metadata: Record<string, string>, errors: string[] }>} manifestMap
   * @param {Record<string, Record<string, unknown>>} metadataByFile
   */
  function resolveOverrides(fileName, manifestMap, metadataByFile) {
    const lower = fileName.toLowerCase();
    const manifestEntry = manifestMap.get(lower);
    const formEntry = metadataByFile[fileName] || metadataByFile[lower] || {};
    return {
      manifestErrors: manifestEntry?.errors || [],
      mergedOverrides: {
        ...(manifestEntry?.metadata || {}),
        ...formEntry,
      },
    };
  }

  /**
   * Processes all `en_cola` items of a batch sequentially (one file at a time).
   * @param {string} batchId
   * @param {string | null} actorId
   */
  async function processBatch(batchId, actorId) {
    await bulkRepository.updateBatchStatus(batchId, { status: 'procesando', finished: false });
    const items = await bulkRepository.findItemsByBatchId(batchId);

    for (const item of items) {
      if (item.status !== 'en_cola') {
        continue;
      }

      if (!item.tempPath) {
        await bulkRepository.updateItem(item.id, {
          status: 'error',
          message: 'No existe archivo temporal disponible para procesar este ítem.',
        });
        continue;
      }

      try {
        const buffer = await fileStorage.read(item.tempPath);
        const result = await documentsService.uploadSingle({
          file: {
            originalname: item.fileName,
            buffer,
            mimetype: 'application/octet-stream',
          },
          formMetadata: item.metadata || {},
          actorId,
          onStage: async (stage) => {
            await bulkRepository.updateItem(item.id, { status: stage });
          },
        });

        if (result.status === 'requiere_ocr') {
          await bulkRepository.updateItem(item.id, {
            status: 'error',
            message: result.message || 'El PDF parece escaneado y requiere OCR.',
          });
        } else if (result.status === 'omitido') {
          await fileStorage.remove(item.tempPath).catch(() => {});
          await bulkRepository.updateItem(item.id, {
            status: 'omitido',
            docCode: result.document?.docCode || item.docCode,
            message: result.message || 'Duplicado omitido.',
            chunksCreated: 0,
            tempPath: null,
          });
        } else {
          await fileStorage.remove(item.tempPath).catch(() => {});
          await bulkRepository.updateItem(item.id, {
            status: 'listo',
            docCode: result.document?.docCode || item.docCode,
            message: 'Procesado correctamente.',
            chunksCreated: result.chunksCreated ?? 0,
            tempPath: null,
          });
        }
      } catch (err) {
        logger.warn({ batchId, itemId: item.id, err }, 'Bulk ingestion item failed');
        const detailSuffix =
          Array.isArray(err.details) && err.details.length > 0
            ? ` (${err.details.map((d) => `${d.field}: ${d.issue}`).join('; ')})`
            : '';
        await bulkRepository.updateItem(item.id, {
          status: 'error',
          message: `${err.message || 'Error al procesar el archivo.'}${detailSuffix}`,
        });
      }
    }

    const finalItems = await bulkRepository.findItemsByBatchId(batchId);
    const summary = summarizeItems(finalItems);
    const finalStatus = summary.error > 0 ? 'con_errores' : 'completado';
    await bulkRepository.updateBatchStatus(batchId, { status: finalStatus, finished: true });

    await auditService.record({
      userId: actorId,
      action: 'bulk.finish',
      entity: 'ingestion_batches',
      entityId: batchId,
      detail: { status: finalStatus, ...summary },
    });
  }

  return {
    /**
     * Validates files + optional manifest without saving anything permanent (`POST /bulk/preview`).
     * @param {{ files: Array<{ originalname: string, buffer: Buffer, size: number }>, manifestFile?: { buffer: Buffer }, metadataByFile?: Record<string, Record<string, unknown>> }} input
     */
    async preview({ files = [], manifestFile, metadataByFile = {} }) {
      if (files.length === 0) {
        throw new ValidationError('Debe seleccionar al menos un archivo para la vista previa.', [
          { field: 'files', issue: 'Al menos un archivo requerido' },
        ]);
      }

      const { byFileName, manifestErrors } = manifestFile
        ? validateManifest(
            manifestFile.buffer,
            files.map((f) => f.originalname),
          )
        : { byFileName: new Map(), manifestErrors: [] };

      const items = [];

      for (const file of files) {
        const reasons = [];
        const { manifestErrors: rowErrors, mergedOverrides } = resolveOverrides(
          file.originalname,
          byFileName,
          metadataByFile,
        );
        reasons.push(...rowErrors);

        let fileHash = null;
        let resolvedMeta = mergedOverrides;
        let status = 'ok';

        try {
          fileHash = hashFileBuffer(file.buffer);
          const prepared = await ingestionService.prepareDocument({
            fileName: file.originalname,
            buffer: file.buffer,
            formMetadata: mergedOverrides,
            skipEmbeddings: true,
          });

          if (prepared.requiresOcr) {
            status = 'error';
            reasons.push('El PDF parece escaneado (sin texto seleccionable) y requiere OCR.');
          } else {
            resolvedMeta = prepared.metadata;
            if (prepared.metadata.docCode && prepared.metadata.version) {
              const existingHash = await bulkRepository.findExistingDocumentHash(
                prepared.metadata.docCode,
                prepared.metadata.version,
              );
              if (existingHash) {
                if (existingHash === fileHash) {
                  status = 'advertencia';
                  reasons.push('Se omitirá: ya existe la misma versión con idéntico contenido.');
                } else {
                  status = 'error';
                  reasons.push('Conflicto: ya existe esa versión con contenido diferente.');
                }
              }
            }
          }
        } catch (err) {
          status = 'error';
          if (Array.isArray(err.details) && err.details.length > 0) {
            reasons.push(...err.details.map((d) => `${d.field}: ${d.issue}`));
          } else {
            reasons.push(err.message);
          }
        }

        if (rowErrors.length > 0) {
          status = 'error';
        }

        items.push({
          fileName: file.originalname,
          sizeBytes: file.size,
          fileHash,
          valid: status !== 'error',
          status,
          reasons,
          metadata: resolvedMeta,
        });
      }

      return { manifestErrors, items };
    },

    /**
     * Creates a persisted ingestion batch, stores temp files in Storage, and enqueues sequential execution.
     */
    async startBatch({ files = [], manifestFile, metadataByFile = {}, actorId }) {
      if (files.length === 0) {
        throw new ValidationError('Debe adjuntar al menos un archivo para iniciar el lote.', [
          { field: 'files', issue: 'Al menos un archivo requerido' },
        ]);
      }

      const { byFileName } = manifestFile
        ? validateManifest(
            manifestFile.buffer,
            files.map((f) => f.originalname),
          )
        : { byFileName: new Map() };

      const batch = await bulkRepository.createBatch({
        createdBy: actorId,
        total: files.length,
      });

      const createdItems = [];
      for (const file of files) {
        const { mergedOverrides } = resolveOverrides(file.originalname, byFileName, metadataByFile);
        const safeName = sanitizeFileName(file.originalname);
        const tempPath = `temp/batches/${batch.id}/${randomUUID()}_${safeName}`;
        await fileStorage.save(tempPath, file.buffer, file.mimetype || 'application/octet-stream');

        const item = await bulkRepository.createItem({
          batchId: batch.id,
          fileName: file.originalname,
          docCode: mergedOverrides.docCode ? String(mergedOverrides.docCode) : null,
          status: 'en_cola',
          metadata: mergedOverrides,
          tempPath,
        });
        createdItems.push(item);
      }

      await auditService.record({
        userId: actorId,
        action: 'bulk.start',
        entity: 'ingestion_batches',
        entityId: batch.id,
        detail: { total: files.length },
      });

      jobQueue.enqueue(`bulk:${batch.id}`, () => processBatch(batch.id, actorId));

      return {
        batchId: batch.id,
        status: batch.status,
        total: batch.total,
        items: createdItems,
      };
    },

    async getBatchStatus(batchId) {
      const batch = await bulkRepository.findBatchById(batchId);
      if (!batch) {
        throw new NotFoundError('El lote de carga masiva no existe.');
      }
      const items = await bulkRepository.findItemsByBatchId(batchId);
      return {
        batch: {
          ...batch,
          summary: summarizeItems(items),
        },
        items,
      };
    },

    async getBatchReportCsv(batchId) {
      const { items } = await this.getBatchStatus(batchId);
      const lines = ['Archivo,Código,Estado,Fragmentos,Mensaje'];
      for (const item of items) {
        lines.push(
          [
            csvCell(item.fileName),
            csvCell(item.docCode || ''),
            csvCell(item.status),
            csvCell(item.chunksCreated ?? 0),
            csvCell(item.message || ''),
          ].join(','),
        );
      }
      return `\uFEFF${lines.join('\n')}\n`;
    },

    async retryFailed(batchId, actorId) {
      const batch = await bulkRepository.findBatchById(batchId);
      if (!batch) {
        throw new NotFoundError('El lote de carga masiva no existe.');
      }

      const resetCount = await bulkRepository.resetFailedItemsForRetry(batchId);
      if (resetCount === 0) {
        return { batchId, requeuedCount: 0, status: batch.status };
      }

      await bulkRepository.updateBatchStatus(batchId, { status: 'pendiente', finished: false });
      await auditService.record({
        userId: actorId,
        action: 'bulk.retry_failed',
        entity: 'ingestion_batches',
        entityId: batchId,
        detail: { requeuedCount: resetCount },
      });

      jobQueue.enqueue(`bulk-retry:${batchId}`, () => processBatch(batchId, actorId));

      return { batchId, requeuedCount: resetCount, status: 'pendiente' };
    },

    /**
     * Requeues any batches interrupted by a process restart.
     * @returns {Promise<string[]>} list of resumed batch IDs
     */
    async recoverInterruptedBatches() {
      const batchIds = await bulkRepository.recoverInterruptedItems();
      for (const batchId of batchIds) {
        const batch = await bulkRepository.findBatchById(batchId);
        jobQueue.enqueue(`bulk-recover:${batchId}`, () =>
          processBatch(batchId, batch?.createdBy ?? null),
        );
      }
      return batchIds;
    },
  };
}
