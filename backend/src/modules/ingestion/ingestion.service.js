import { z } from 'zod';
import { ValidationError } from '../../core/errors/index.js';
import { hashFileBuffer } from '../../shared/crypto/hash-file.js';
import { extractDocumentContent } from './extractors/index.js';
import { parseCsvRecords } from './extractors/csv.extractor.js';
import { chunkDocument } from './chunker.js';
import {
  evaluateExtractionQuality,
  suggestDocType,
  suggestDocumentMetadata,
  titleFromFileName,
} from './metadata-suggester.js';
import { findLikelyVersionMatch, nextDocumentVersion } from './version-detector.js';
import { buildOfficialDocxTemplate } from './docx-template.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DMY_DATE_REGEX = /^(\d{2})[/-](\d{2})[/-](\d{4})$/;

const VALID_DOC_TYPES = new Set([
  'reglamento',
  'instructivo',
  'formato',
  'calendario',
  'arancel',
  'circular',
  'faq',
]);

const VALID_STATUSES = new Set(['vigente', 'derogado', 'borrador']);

const DOC_TYPE_SYNONYMS = [
  [/reglamento|normativa|politica|estatuto|resolucion/, 'reglamento'],
  [/calendario|cronograma|horario|fechas/, 'calendario'],
  [/arancel|tarifa|pago|costo|matricula|beca|devolucion/, 'arancel'],
  [/formato|formulario|solicitud|plantilla/, 'formato'],
  [/circular|comunicado|aviso|memorando|oficio/, 'circular'],
  [/faq|preguntas|frecuentes/, 'faq'],
  [
    /instructivo|guia|manual|procedimiento|informacion|catalogo|oferta|carrera|canal|directorio|tramite/,
    'instructivo',
  ],
];

function stripAccentsLower(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normalizes a raw `docType` string (case, accents, common Spanish synonyms) to a valid enum value.
 * Falls back to keyword-based `suggestDocType` so templates with custom labels never fail ingestion.
 * @param {unknown} raw
 * @param {string} title
 * @param {string} sampleText
 * @returns {string}
 */
export function normalizeDocType(raw, title = '', sampleText = '') {
  const clean = stripAccentsLower(raw);
  if (VALID_DOC_TYPES.has(clean)) {
    return clean;
  }
  if (clean) {
    for (const [pattern, mapped] of DOC_TYPE_SYNONYMS) {
      if (pattern.test(clean)) {
        return mapped;
      }
    }
  }
  return suggestDocType(title, sampleText);
}

function normalizeStatus(raw) {
  const clean = stripAccentsLower(raw);
  return VALID_STATUSES.has(clean) ? clean : 'vigente';
}

function normalizeDateField(raw) {
  if (raw === undefined || raw === null) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed || /^[_-]+$/.test(trimmed) || /^(n\/a|na|ninguna|sin fecha)$/i.test(trimmed)) {
    return undefined;
  }
  if (DATE_REGEX.test(trimmed)) {
    return trimmed;
  }
  const dmy = trimmed.match(DMY_DATE_REGEX);
  if (dmy) {
    return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  }
  return trimmed;
}

const KEY_FACTS_AI_SCHEMA = {
  type: 'object',
  properties: {
    facts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          factLabel: { type: 'string' },
          factValue: { type: 'string' },
          validFrom: { type: 'string' },
        },
        required: ['topic', 'factLabel', 'factValue'],
      },
    },
  },
  required: ['facts'],
};

const resolvedMetadataSchema = z
  .object({
    docCode: z.string().trim().min(2).max(80).optional(),
    title: z.string().trim().min(3, 'El título es obligatorio (mín. 3 caracteres).').max(250),
    docType: z
      .enum(['reglamento', 'instructivo', 'formato', 'calendario', 'arancel', 'circular', 'faq'])
      .default('instructivo'),
    version: z.string().trim().min(1).max(40).optional(),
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

function mergeMetadata(yamlMeta, formMeta, fallbackTitle, sampleText) {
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
  if (!merged.title) {
    merged.title = fallbackTitle;
  }
  merged.docType = normalizeDocType(merged.docType, String(merged.title), sampleText);
  if (merged.status !== undefined) {
    merged.status = normalizeStatus(merged.status);
  }
  for (const dateKey of ['issuedOn', 'validFrom', 'validTo']) {
    if (merged[dateKey] !== undefined) {
      const normalizedDate = normalizeDateField(merged[dateKey]);
      if (normalizedDate) {
        merged[dateKey] = normalizedDate;
      } else {
        delete merged[dateKey];
      }
    }
  }
  return merged;
}

/**
 * Creates the ingestion service responsible for extraction, smart metadata suggestions,
 * version detection, chunking, embedding generation, and AI-assisted key-fact extraction.
 * @param {{
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   llmProvider?: import('../../core/ports/llm-provider.port.js').LlmProvider
 * }} deps
 */
export function createIngestionService({ embeddingProvider, llmProvider = null }) {
  return {
    /**
     * Previews a document without saving: extracts text, evaluates extraction quality,
     * suggests metadata (heuristics + optional AI), previews chunks, and detects version matches.
     */
    async previewDocument({ fileName, buffer, existingDocuments = [], useAi = false }) {
      const extracted = await extractDocumentContent({ fileName, buffer });
      if (extracted.requiresOcr) {
        return {
          fileName,
          requiresOcr: true,
          suggested: null,
          aiSuggested: false,
          warnings: [
            'El PDF parece escaneado (sin texto seleccionable) y requiere OCR antes de cargarse.',
          ],
          extractionQuality: {
            pageCount: extracted.rawPageCount || 1,
            totalChars: 0,
            charsPerPage: 0,
            unreadableRatio: 1,
            level: 'baja',
            warning: 'Sin texto seleccionable.',
          },
          extractedTextPreview: '',
          chunksPreview: [],
          versionMatch: null,
        };
      }

      const extractionQuality = evaluateExtractionQuality({
        text: extracted.text,
        pages: extracted.pages,
        rawPageCount: extracted.rawPageCount,
      });

      const { suggested, aiSuggested, warnings } = await suggestDocumentMetadata({
        fileName,
        text: extracted.text,
        extractedMetadata: extracted.metadata,
        llmProvider,
        useAi,
      });

      if (extractionQuality.warning) {
        warnings.push(extractionQuality.warning);
      }

      const chunks = chunkDocument({
        title: suggested.title,
        pages: extracted.pages,
      });

      const versionMatch = findLikelyVersionMatch(suggested.title, existingDocuments);

      return {
        fileName,
        requiresOcr: false,
        suggested,
        aiSuggested,
        warnings,
        extractionQuality,
        extractedTextPreview: extracted.text.slice(0, 1800),
        chunksPreview: chunks.slice(0, 8).map((c) => ({
          position: c.position,
          section: c.section,
          page: c.page,
          tokens: c.tokens,
          excerpt: c.content.slice(0, 260),
        })),
        totalChunks: chunks.length,
        versionMatch,
      };
    },

    /**
     * Extracts text & metadata, validates (only title + readable text required), chunks, and embeds.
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
          warnings: [],
          embedModel: embeddingProvider.modelName,
        };
      }

      const fallbackTitle = titleFromFileName(fileName);
      const merged = mergeMetadata(extracted.metadata, formMetadata, fallbackTitle, extracted.text);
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

      const warnings = [];
      if (!parsedMeta.data.validFrom) {
        warnings.push(
          'Documento cargado sin fecha de vigencia; en las citas se mostrará la fecha de carga.',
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
          warnings,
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
        warnings,
        embedModel: embeddingProvider.modelName,
      };
    },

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
     * AI-assisted key-fact extraction from document text for mandatory human review.
     * Never writes to the database directly.
     */
    async extractKeyFactsFromText({ title, text }) {
      if (!llmProvider) {
        return [];
      }
      const res = await llmProvider.generateJson({
        systemPrompt:
          'Extrae datos clave exactos (fechas, montos, aranceles, plazos, porcentajes, requisitos puntuales) del documento oficial del ITSI. Devuelve JSON con { "facts": [{ "topic", "factLabel", "factValue", "validFrom" }] }. No inventes datos que no estén en el texto.',
        userPrompt: `Documento: ${title}\n\nContenido:\n${String(text || '').slice(0, 8000)}`,
        schema: KEY_FACTS_AI_SCHEMA,
        temperature: 0.1,
      });
      const rawFacts = Array.isArray(res?.json?.facts) ? res.json.facts : [];
      return rawFacts
        .filter((f) => f.topic && f.factLabel && f.factValue)
        .slice(0, 20)
        .map((f) => ({
          topic: String(f.topic).trim().slice(0, 150),
          factLabel: String(f.factLabel).trim().slice(0, 150),
          factValue: String(f.factValue).trim().slice(0, 500),
          validFrom: /^\d{4}-\d{2}-\d{2}$/.test(String(f.validFrom || ''))
            ? String(f.validFrom)
            : '',
        }));
    },

    buildWordTemplate() {
      return buildOfficialDocxTemplate();
    },

    nextVersion(currentVersion) {
      return nextDocumentVersion(currentVersion);
    },

    parseCsv(input) {
      const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input || '');
      return parseCsvRecords(text);
    },
  };
}
