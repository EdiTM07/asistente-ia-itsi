import { randomUUID } from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/index.js';
import { sanitizeFileName } from '../../shared/http/middlewares/upload.js';

/**
 * Creates the documents service managing upload, versioning, Storage sync, and reprocessing.
 * @param {{
 *   documentRepository: ReturnType<import('./document.repository.js').createDocumentRepository>,
 *   ingestionService: ReturnType<import('../ingestion/index.js').createIngestionModule>['service'],
 *   fileStorage: import('../../core/ports/file-storage.port.js').FileStorage,
 *   runInTransaction: <T>(fn: (tx: import('pg').PoolClient) => Promise<T>) => Promise<T>,
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createDocumentService({
  documentRepository,
  ingestionService,
  fileStorage,
  runInTransaction,
  auditService,
}) {
  return {
    async list(filters) {
      return documentRepository.findAll(filters);
    },

    async getById(id) {
      const doc = await documentRepository.findById(id);
      if (!doc) {
        throw new NotFoundError('El documento solicitado no existe.');
      }
      return doc;
    },

    async getChunks(id) {
      await this.getById(id);
      return documentRepository.findChunksByDocumentId(id);
    },

    async previewFiles({ files = [], useAi = false }) {
      if (!files || files.length === 0) {
        throw new ValidationError('Debe adjuntar al menos un archivo para previsualizar.', [
          { field: 'files', issue: 'Al menos un archivo es obligatorio' },
        ]);
      }
      const existingDocuments = await documentRepository.findActiveSummaries();
      const items = [];
      for (const file of files) {
        try {
          const item = await ingestionService.previewDocument({
            fileName: file.originalname,
            buffer: file.buffer,
            existingDocuments,
            useAi,
          });
          items.push({ ...item, error: null });
        } catch (err) {
          items.push({
            fileName: file.originalname,
            requiresOcr: false,
            suggested: null,
            aiSuggested: false,
            warnings: [],
            extractionQuality: null,
            extractedTextPreview: '',
            chunksPreview: [],
            totalChunks: 0,
            versionMatch: null,
            error: err?.message || 'Error al analizar el archivo.',
          });
        }
      }
      return { items };
    },

    getWordTemplateBuffer() {
      return ingestionService.buildWordTemplate();
    },

    async extractKeyFactsFromDocument(documentId) {
      const doc = await this.getById(documentId);
      const chunks = await documentRepository.findChunksByDocumentId(documentId);
      const text = chunks.map((c) => c.content).join('\n\n');
      const facts = await ingestionService.extractKeyFactsFromText({ title: doc.title, text });
      return { documentId: doc.id, documentTitle: doc.title, facts };
    },

    async undoVersion({ documentId, previousDocumentId, actorId }) {
      const newDoc = await this.getById(documentId);
      const prevDoc = await this.getById(previousDocumentId);

      await runInTransaction(async (tx) => {
        await documentRepository.updateStatus(newDoc.id, 'derogado', tx);
        await documentRepository.updateStatus(prevDoc.id, 'vigente', tx);
      });

      await auditService.record({
        userId: actorId,
        action: 'document.undo_version',
        entity: 'documents',
        entityId: documentId,
        detail: { repealedId: newDoc.id, reactivatedId: prevDoc.id },
      });

      return { repealedId: newDoc.id, reactivatedId: prevDoc.id };
    },

    /**
     * Ingests a single uploaded document: validates, checks OCR & idempotency, embeds,
     * saves original to private Storage, supersedes prior active version, and stores chunks atomically.
     * @param {{ file: { originalname: string, buffer: Buffer, mimetype: string }, formMetadata?: Record<string, unknown>, isSample?: boolean, actorId: string | null }} input
     */
    async uploadSingle({ file, formMetadata = {}, isSample = false, actorId, onStage }) {
      const reportStage = async (stage) => {
        if (onStage) {
          await onStage(stage);
        }
      };

      if (!file || !file.buffer) {
        throw new ValidationError('Debe adjuntar un archivo para subir el documento.', [
          { field: 'file', issue: 'Archivo requerido' },
        ]);
      }

      await reportStage('leyendo');
      const prepared = await ingestionService.prepareDocument({
        fileName: file.originalname,
        buffer: file.buffer,
        formMetadata,
        skipEmbeddings: true,
      });

      if (prepared.requiresOcr) {
        return {
          status: 'requiere_ocr',
          requiresOcr: true,
          document: null,
          chunksCreated: 0,
          message:
            'El PDF parece escaneado (sin texto seleccionable) y requiere OCR antes de cargarse.',
        };
      }

      await reportStage('dividiendo');
      const { fileHash, warnings = [] } = prepared;
      const metadata = { ...prepared.metadata };
      let targetSupersededDoc = null;

      if (formMetadata.supersedeDocumentId) {
        targetSupersededDoc = await documentRepository.findById(
          String(formMetadata.supersedeDocumentId),
        );
        if (targetSupersededDoc) {
          metadata.docCode = targetSupersededDoc.docCode;
          metadata.version = ingestionService.nextVersion(targetSupersededDoc.version);
        }
      }

      if (!metadata.version) {
        metadata.version = 'v1';
      }

      if (metadata.docCode) {
        const existing = await documentRepository.findByCodeAndVersion(
          metadata.docCode,
          metadata.version,
        );

        if (existing) {
          if (existing.fileHash === fileHash) {
            return {
              status: 'omitido',
              requiresOcr: false,
              reason: 'duplicate_hash',
              document: existing,
              chunksCreated: 0,
              warnings,
              message: 'Documento omitido: la misma versión con idéntico contenido ya existe.',
            };
          }
          throw new ConflictError(
            `Ya existe el documento ${metadata.docCode} versión ${metadata.version} con contenido diferente.`,
          );
        }
      }

      await reportStage('embeddings');
      const chunksWithEmbeddings = await ingestionService.embedChunks(prepared.chunks);
      const documentId = randomUUID();
      const safeName = sanitizeFileName(file.originalname);
      const storagePath = `documents/${documentId}/${safeName}`;

      await reportStage('guardando');
      await fileStorage.save(storagePath, file.buffer, file.mimetype || 'application/octet-stream');

      let createdDoc;
      let superseded = [];

      try {
        await runInTransaction(async (tx) => {
          if (!metadata.docCode) {
            const year = new Date().getUTCFullYear();
            metadata.docCode = await documentRepository.nextDocCodeSequence(year, tx);
          }

          if (metadata.status === 'vigente') {
            superseded = await documentRepository.supersedeActiveByCode(metadata.docCode, tx);
          }

          createdDoc = await documentRepository.createDocument(
            {
              id: documentId,
              ...metadata,
              filePath: storagePath,
              fileHash,
              isSample,
              uploadedBy: actorId,
            },
            tx,
          );

          await documentRepository.insertChunks(documentId, chunksWithEmbeddings, tx);
        });
      } catch (err) {
        await fileStorage.remove(storagePath).catch(() => {});
        throw err;
      }

      await auditService.record({
        userId: actorId,
        action: 'document.upload',
        entity: 'documents',
        entityId: documentId,
        detail: {
          docCode: metadata.docCode,
          version: metadata.version,
          chunksCreated: chunksWithEmbeddings.length,
          supersededCount: superseded.length,
        },
      });

      if (superseded.length > 0) {
        await auditService.record({
          userId: actorId,
          action: 'document.supersede',
          entity: 'documents',
          entityId: documentId,
          detail: { docCode: metadata.docCode, superseded },
        });
      }

      return {
        status: 'listo',
        requiresOcr: false,
        document: { ...createdDoc, chunksCount: chunksWithEmbeddings.length },
        chunksCreated: chunksWithEmbeddings.length,
        supersededCount: superseded.length,
        supersededDocumentId: superseded[0]?.id || targetSupersededDoc?.id || null,
        warnings,
      };
    },

    async updateStatus(id, status, actorId) {
      const updated = await documentRepository.updateStatus(id, status);
      if (!updated) {
        throw new NotFoundError('El documento solicitado no existe.');
      }

      await auditService.record({
        userId: actorId,
        action: 'document.status',
        entity: 'documents',
        entityId: id,
        detail: { status },
      });

      return updated;
    },

    async remove(id, actorId) {
      const existing = await documentRepository.findById(id);
      if (!existing) {
        throw new NotFoundError('El documento solicitado no existe.');
      }

      if (existing.filePath) {
        await fileStorage.remove(existing.filePath);
      }

      await documentRepository.deleteDocument(id);

      await auditService.record({
        userId: actorId,
        action: 'document.delete',
        entity: 'documents',
        entityId: id,
        detail: { docCode: existing.docCode, version: existing.version },
      });
    },

    async reprocess(id, actorId) {
      const doc = await this.getById(id);
      if (!doc.filePath) {
        throw new ValidationError(
          'El documento no tiene archivo original almacenado para reprocesar.',
        );
      }

      const buffer = await fileStorage.read(doc.filePath);
      const fileName = doc.filePath.split('/').pop() || `${doc.docCode}.md`;
      const prepared = await ingestionService.prepareDocument({
        fileName,
        buffer,
        formMetadata: {
          docCode: doc.docCode,
          title: doc.title,
          docType: doc.docType,
          version: doc.version,
          status: doc.status,
          issuedOn: doc.issuedOn,
          validFrom: doc.validFrom,
          validTo: doc.validTo,
          sourceRef: doc.sourceRef,
        },
        skipEmbeddings: false,
      });

      if (prepared.requiresOcr) {
        return { status: 'requiere_ocr', requiresOcr: true, chunksCreated: 0 };
      }

      await runInTransaction(async (tx) => {
        await documentRepository.deleteChunksByDocumentId(id, tx);
        await documentRepository.insertChunks(id, prepared.chunks, tx);
        await documentRepository.touchUpdatedAt(id, tx);
      });

      await auditService.record({
        userId: actorId,
        action: 'document.reprocess',
        entity: 'documents',
        entityId: id,
        detail: { chunksCreated: prepared.chunks.length },
      });

      return {
        status: 'listo',
        requiresOcr: false,
        documentId: id,
        chunksCreated: prepared.chunks.length,
      };
    },
  };
}
