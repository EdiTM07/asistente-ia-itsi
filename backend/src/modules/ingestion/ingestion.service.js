import { z } from 'zod';
import { ValidationError } from '../../core/errors/index.js';
import { hashFileBuffer } from '../../shared/crypto/hash-file.js';
import { extractDocumentContent } from './extractors/index.js';
import { parseCsvRecords } from './extractors/csv.extractor.js';
import { chunkDocument } from './chunker.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const resolvedMetadataSchema = z
  .object({
    docCode: z.string().trim().min(2, 'doc_code es obligatorio').max(80),
    title: z.string().trim().min(3, 'title es obligatorio').max(250),
    docType: z.enum([
      'reglamento',
      'instructivo',
      'formato',
      'calendario',
      'arancel',
      'circular',
      'faq',
    ]),
    version: z.string().trim().min(1, 'version es obligatoria').max(40),
    status: z.enum(['vigente', 'derogado', 'borrador']).default('vigente'),
    issuedOn: z
      .string()
      .regex(DATE_REGEX, 'issued_on debe usar formato YYYY-MM-DD')
      .nullable()
      .optional(),
    validFrom: z
      .string()
      .regex(DATE_REGEX, 'valid_from debe usar formato YYYY-MM-DD')
      .nullable()
      .optional(),
    validTo: z
      .string()
      .regex(DATE_REGEX, 'valid_to debe usar formato YYYY-MM-DD')
      .nullable()
      .optional(),
    sourceRef: z.string().trim().max(300).nullable().optional(),
  })
  .refine((data) => !data.validFrom || !data.validTo || data.validTo >= data.validFrom, {
    message: 'vigencia_hasta debe ser mayor o igual a vigencia_desde',
    path: ['validTo'],
  });

/**
 * Merges metadata with priority: formMetadata > yamlMetadata.
 * @param {Record<string, unknown>} yamlMeta
 * @param {Record<string, unknown>} formMeta
 */
function mergeMetadata(yamlMeta, formMeta) {
  const keys = [
    'docCode',
    'title',
    'docType',
    'version',
    'status',
    'issuedOn',
    'validFrom',
    'validTo',
    'sourceRef',
  ];
  /** @type {Record<string, unknown>} */
  const merged = {};
  for (const key of keys) {
    const formVal = formMeta?.[key];
    const yamlVal = yamlMeta?.[key];
    const chosen = formVal !== undefined && formVal !== null && formVal !== '' ? formVal : yamlVal;
    if (chosen !== undefined && chosen !== null && chosen !== '') {
      merged[key] = chosen;
    }
  }
  return merged;
}

/**
 * Creates the ingestion service responsible for extraction, metadata resolution, chunking,
 * embedding generation, and CSV parsing.
 * @param {{ embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider }} deps
 */
export function createIngestionService({ embeddingProvider }) {
  return {
    /**
     * Extracts text & YAML metadata, validates merged metadata, chunks content, and embeds chunks.
     * @param {{ fileName: string, buffer: Buffer, formMetadata?: Record<string, unknown>, skipEmbeddings?: boolean }} input
     */
    async prepareDocument({ fileName, buffer, formMetadata = {}, skipEmbeddings = false }) {
      const fileHash = hashFileBuffer(buffer);
      const extracted = await extractDocumentContent({ fileName, buffer });

      if (extracted.requiresOcr) {
        return {
          requiresOcr: true,
          fileHash,
          ext: extracted.ext,
          metadata: null,
          chunks: [],
          embedModel: embeddingProvider.modelName,
        };
      }

      const merged = mergeMetadata(extracted.metadata, formMetadata);
      const parsedMeta = resolvedMetadataSchema.safeParse(merged);
      if (!parsedMeta.success) {
        const details = parsedMeta.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'metadata',
          issue: issue.message,
        }));
        throw new ValidationError(
          'Los metadatos del documento están incompletos o son inválidos.',
          details,
        );
      }

      const chunks = chunkDocument({
        title: parsedMeta.data.title,
        pages: extracted.pages,
      });

      if (chunks.length === 0) {
        throw new ValidationError('El documento no contiene texto procesable para indexar.', [
          { field: 'file', issue: 'Sin texto extraíble' },
        ]);
      }

      if (skipEmbeddings) {
        return {
          requiresOcr: false,
          fileHash,
          ext: extracted.ext,
          metadata: parsedMeta.data,
          chunks,
          embedModel: embeddingProvider.modelName,
        };
      }

      const embeddings = await embeddingProvider.embed(
        chunks.map((c) => c.content),
        { taskType: 'RETRIEVAL_DOCUMENT' },
      );

      const chunksWithEmbeddings = chunks.map((chunk, idx) => ({
        ...chunk,
        embedding: embeddings[idx],
        embedModel: embeddingProvider.modelName,
      }));

      return {
        requiresOcr: false,
        fileHash,
        ext: extracted.ext,
        metadata: parsedMeta.data,
        chunks: chunksWithEmbeddings,
        embedModel: embeddingProvider.modelName,
      };
    },

    /**
     * Generates embeddings for pre-chunked document segments.
     * @param {Array<{ section: string, page: number | null, position: number, content: string, tokens: number }>} chunks
     */
    async embedChunks(chunks) {
      const embeddings = await embeddingProvider.embed(
        chunks.map((c) => c.content),
        { taskType: 'RETRIEVAL_DOCUMENT' },
      );
      return chunks.map((chunk, idx) => ({
        ...chunk,
        embedding: embeddings[idx],
        embedModel: embeddingProvider.modelName,
      }));
    },

    /**
     * Parses a CSV buffer into headers and normalized row records.
     * @param {Buffer | string} input
     * @returns {{ headers: string[], rows: Array<Record<string, string>> }}
     */
    parseCsv(input) {
      const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input || '');
      return parseCsvRecords(text);
    },
  };
}
