import { sendOk } from '../../shared/http/responses.js';
import { parseMetadataByFile } from './bulk.schemas.js';

/**
 * Creates HTTP handlers for bulk document ingestion (`/admin/documents/bulk/*`).
 * @param {{ bulkService: ReturnType<import('./bulk.service.js').createBulkService> }} deps
 */
export function createBulkController({ bulkService }) {
  return {
    async preview(req, res, next) {
      try {
        const files = req.files?.files || [];
        const manifestFile = req.files?.manifest?.[0];
        const metadataByFile = parseMetadataByFile(req.body?.metadataByFile);

        const result = await bulkService.preview({ files, manifestFile, metadataByFile });
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async startBatch(req, res, next) {
      try {
        const files = req.files?.files || [];
        const manifestFile = req.files?.manifest?.[0];
        const metadataByFile = parseMetadataByFile(req.body?.metadataByFile);

        const result = await bulkService.startBatch({
          files,
          manifestFile,
          metadataByFile,
          actorId: req.user.id,
        });
        return res.status(202).json(result);
      } catch (err) {
        return next(err);
      }
    },

    async getStatus(req, res, next) {
      try {
        const result = await bulkService.getBatchStatus(req.validated.params.batchId);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async downloadReport(req, res, next) {
      try {
        const { batchId } = req.validated.params;
        const csv = await bulkService.getBatchReportCsv(batchId);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="informe-lote-${batchId}.csv"`);
        return res.status(200).send(csv);
      } catch (err) {
        return next(err);
      }
    },

    async retryFailed(req, res, next) {
      try {
        const result = await bulkService.retryFailed(req.validated.params.batchId, req.user.id);
        return res.status(202).json(result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
