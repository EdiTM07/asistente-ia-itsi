import { NotFoundError, ValidationError } from '../../core/errors/index.js';

const REQUIRED_CSV_COLUMNS = ['tema', 'etiqueta', 'valor'];

/**
 * Creates the key-facts service (CRUD + CSV import with embeddings).
 * @param {{
 *   keyFactRepository: ReturnType<import('./key-fact.repository.js').createKeyFactRepository>,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   ingestionService: { parseCsv: (input: Buffer | string) => { headers: string[], rows: Array<Record<string, string>> } },
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createKeyFactService({
  keyFactRepository,
  embeddingProvider,
  ingestionService,
  auditService,
}) {
  return {
    async list() {
      return keyFactRepository.findAll();
    },

    async create(input, actorId) {
      const [embedding] = await embeddingProvider.embed([`${input.topic}: ${input.factLabel}`], {
        taskType: 'RETRIEVAL_DOCUMENT',
      });
      const created = await keyFactRepository.create({ ...input, embedding });

      await auditService.record({
        userId: actorId,
        action: 'key_fact.create',
        entity: 'key_facts',
        entityId: created.id,
      });

      return created;
    },

    async update(id, input, actorId) {
      const existing = await keyFactRepository.findById(id);
      if (!existing) {
        throw new NotFoundError('El dato clave especificado no existe.');
      }

      const fields = { ...input };
      if (input.topic !== undefined || input.factLabel !== undefined) {
        const nextTopic = input.topic ?? existing.topic;
        const nextLabel = input.factLabel ?? existing.factLabel;
        const [embedding] = await embeddingProvider.embed([`${nextTopic}: ${nextLabel}`], {
          taskType: 'RETRIEVAL_DOCUMENT',
        });
        fields.embedding = embedding;
      }

      const updated = await keyFactRepository.update(id, fields);

      await auditService.record({
        userId: actorId,
        action: 'key_fact.update',
        entity: 'key_facts',
        entityId: id,
      });

      return updated;
    },

    async remove(id, actorId) {
      const deleted = await keyFactRepository.remove(id);
      if (!deleted) {
        throw new NotFoundError('El dato clave especificado no existe.');
      }

      await auditService.record({
        userId: actorId,
        action: 'key_fact.delete',
        entity: 'key_facts',
        entityId: id,
      });
    },

    /**
     * Imports key facts from a CSV buffer/string (`doc_code,tema,etiqueta,valor,vigencia_desde,vigencia_hasta`).
     * @param {{ csvBuffer: Buffer | string, isSample?: boolean, actorId: string | null }} input
     */
    async importCsv({ csvBuffer, isSample = false, actorId }) {
      const { headers, rows } = ingestionService.parseCsv(csvBuffer);

      for (const col of REQUIRED_CSV_COLUMNS) {
        if (!headers.includes(col)) {
          throw new ValidationError(
            `Falta la columna obligatoria "${col}" en el CSV de datos clave.`,
            [{ field: 'file', issue: `Columna requerida ausente: ${col}` }],
          );
        }
      }

      const validRows = rows.filter((r) => r.tema && r.etiqueta && r.valor);
      if (validRows.length === 0) {
        throw new ValidationError('El CSV no contiene filas válidas de datos clave.', [
          { field: 'file', issue: 'Sin filas válidas' },
        ]);
      }

      const embeddings = await embeddingProvider.embed(
        validRows.map((r) => `${r.tema}: ${r.etiqueta}`),
        { taskType: 'RETRIEVAL_DOCUMENT' },
      );

      const imported = [];
      for (let i = 0; i < validRows.length; i += 1) {
        const r = validRows[i];
        const documentId = r.doc_code
          ? await keyFactRepository.findActiveDocumentIdByCode(r.doc_code)
          : null;

        const created = await keyFactRepository.create({
          documentId,
          topic: r.tema,
          factLabel: r.etiqueta,
          factValue: r.valor,
          validFrom: r.vigencia_desde || null,
          validTo: r.vigencia_hasta || null,
          embedding: embeddings[i],
          isSample,
        });
        imported.push(created);
      }

      await auditService.record({
        userId: actorId,
        action: 'key_fact.import',
        entity: 'key_facts',
        detail: { importedCount: imported.length },
      });

      return { importedCount: imported.length, keyFacts: imported };
    },
  };
}
