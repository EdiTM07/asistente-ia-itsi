import { sendCreated, sendNoContent, sendOk } from '../../shared/http/responses.js';
import { extractFormMetadata } from './document.schemas.js';
import { DOCUMENT_MD_TEMPLATE, MANIFEST_CSV_TEMPLATE } from './document.templates.js';

/**
 * Creates HTTP handlers for documents and templates.
 * @param {{ documentService: ReturnType<import('./document.service.js').createDocumentService> }} deps
 */
export function createDocumentController({ documentService }) {
  return {
    async list(req, res, next) {
      try {
        const documents = await documentService.list(req.validated.query);
        return sendOk(res, { documents });
      } catch (err) {
        return next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const document = await documentService.getById(req.validated.params.id);
        return sendOk(res, { document });
      } catch (err) {
        return next(err);
      }
    },

    async getChunks(req, res, next) {
      try {
        const chunks = await documentService.getChunks(req.validated.params.id);
        return sendOk(res, { chunks });
      } catch (err) {
        return next(err);
      }
    },

    async upload(req, res, next) {
      try {
        const formMetadata = extractFormMetadata(req.body);
        const result = await documentService.uploadSingle({
          file: req.file,
          formMetadata,
          actorId: req.user.id,
        });
        if (result.status === 'listo') {
          return sendCreated(res, result);
        }
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async updateStatus(req, res, next) {
      try {
        const document = await documentService.updateStatus(
          req.validated.params.id,
          req.validated.body.status,
          req.user.id,
        );
        return sendOk(res, { document });
      } catch (err) {
        return next(err);
      }
    },

    async remove(req, res, next) {
      try {
        await documentService.remove(req.validated.params.id, req.user.id);
        return sendNoContent(res);
      } catch (err) {
        return next(err);
      }
    },

    async reprocess(req, res, next) {
      try {
        const result = await documentService.reprocess(req.validated.params.id, req.user.id);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async preview(req, res, next) {
      try {
        const files = req.files?.files || (req.file ? [req.file] : []);
        const useAi = req.query?.useAi === 'true' || req.body?.useAi === 'true';
        const result = await documentService.previewFiles({ files, useAi });
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async undoVersion(req, res, next) {
      try {
        const result = await documentService.undoVersion({
          documentId: req.validated.params.id,
          previousDocumentId: req.validated.body.previousDocumentId,
          actorId: req.user.id,
        });
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async extractKeyFacts(req, res, next) {
      try {
        const result = await documentService.extractKeyFactsFromDocument(req.validated.params.id);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    downloadWordTemplate(_req, res) {
      const buffer = documentService.getWordTemplateBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      res.setHeader('Content-Disposition', 'attachment; filename="plantilla-documento-itsi.docx"');
      return res.status(200).send(buffer);
    },

    downloadDocumentTemplate(_req, res) {
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="plantilla-documento.md"');
      return res.status(200).send(DOCUMENT_MD_TEMPLATE);
    },

    downloadManifestTemplate(_req, res) {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="manifiesto.csv"');
      return res.status(200).send(MANIFEST_CSV_TEMPLATE);
    },
  };
}
