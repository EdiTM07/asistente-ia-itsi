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
      const { metadata, fileHash } = prepared;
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
            message: 'Documento omitido: la misma versión con idéntico contenido ya existe.',
          };
        }
        throw new ConflictError(
          `Ya existe el documento ${metadata.docCode} versión ${metadata.version} con contenido diferente.`,
        );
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
