import { z } from 'zod';

export const documentIdParamsSchema = z.object({
  id: z.string().uuid('El identificador del documento no es un UUID válido.'),
});

export const listDocumentsQuerySchema = z.object({
  status: z.enum(['vigente', 'derogado', 'borrador']).optional(),
  docType: z
    .enum(['reglamento', 'instructivo', 'formato', 'calendario', 'arancel', 'circular', 'faq'])
    .optional(),
  search: z.string().trim().max(120).optional(),
});

export const updateDocumentStatusBodySchema = z.object({
  status: z.enum(['vigente', 'derogado', 'borrador'], {
    error: 'El estado debe ser vigente, derogado o borrador.',
  }),
});

export const undoVersionBodySchema = z.object({
  previousDocumentId: z.string().uuid('El identificador del documento anterior no es válido.'),
});

/**
 * Normalizes optional multipart form fields (accepting camelCase or snake_case).
 * @param {Record<string, unknown>} body
 * @returns {Record<string, unknown>}
 */
export function extractFormMetadata(body = {}) {
  return {
    docCode: body.docCode ?? body.doc_code,
    title: body.title ?? body.titulo,
    docType: body.docType ?? body.doc_type ?? body.tipo,
    version: body.version,
    status: body.status ?? body.estado,
    issuedOn: body.issuedOn ?? body.issued_on ?? body.fecha_emision,
    validFrom: body.validFrom ?? body.valid_from ?? body.vigencia_desde,
    validTo: body.validTo ?? body.valid_to ?? body.vigencia_hasta,
    sourceRef: body.sourceRef ?? body.source_ref ?? body.fuente_oficial,
    supersedeDocumentId: body.supersedeDocumentId ?? body.supersede_document_id,
  };
}
