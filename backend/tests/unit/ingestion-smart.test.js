import { describe, it, expect, vi } from 'vitest';
import {
  detectDateFromText,
  detectResolutionFromText,
  evaluateExtractionQuality,
  isJunkTitle,
  suggestDocType,
  suggestDocumentMetadata,
} from '../../src/modules/ingestion/metadata-suggester.js';
import {
  findLikelyVersionMatch,
  nextDocumentVersion,
} from '../../src/modules/ingestion/version-detector.js';
import { buildOfficialDocxTemplate } from '../../src/modules/ingestion/docx-template.js';
import { extractDocx } from '../../src/modules/ingestion/extractors/docx.extractor.js';
import { extractDocumentContent } from '../../src/modules/ingestion/extractors/index.js';
import { chunkDocument } from '../../src/modules/ingestion/chunker.js';
import {
  createIngestionService,
  normalizeDocType,
} from '../../src/modules/ingestion/ingestion.service.js';

describe('Smart ingestion (auto-metadata, version detection, Word template, headingless PDF chunking)', () => {
  it('discards junk PDF/Word titles and detects dates, resolution numbers, and doc types', async () => {
    expect(isJunkTitle('Microsoft Word - Borrador final.docx')).toBe(true);
    expect(isJunkTitle('Untitled')).toBe(true);
    expect(isJunkTitle('Reglamento de Becas 2026')).toBe(false);

    const sampleText =
      'Resolución Nro. ITSI-OCS-2026-014\nEmitido el 15 de enero de 2026.\nEste reglamento regula los requisitos de matrícula ordinaria y aranceles vigentes.';
    expect(detectDateFromText(sampleText)).toBe('2026-01-15');
    expect(detectResolutionFromText(sampleText)).toContain('ITSI-OCS-2026-014');
    expect(suggestDocType('Normativa estudiantil', sampleText)).toBe('reglamento');

    const { suggested, aiSuggested, warnings } = await suggestDocumentMetadata({
      fileName: 'requisitos_matricula_2026.pdf',
      text: sampleText,
      extractedMetadata: { title: 'Microsoft Word - Doc1' },
    });

    expect(aiSuggested).toBe(false);
    expect(suggested.title).not.toMatch(/Microsoft Word/i);
    expect(suggested.validFrom).toBe('2026-01-15');
    expect(suggested.sourceRef).toContain('ITSI-OCS-2026-014');
    expect(warnings).toHaveLength(0);
  });

  it('supports optional AI metadata suggestion flagged aiSuggested=true and warns when no validity date', async () => {
    const llmProvider = {
      generateJson: vi.fn().mockResolvedValue({
        json: {
          title: 'Guía de Homologación de Asignaturas',
          docType: 'instructivo',
          validFrom: '',
          sourceRef: 'RES-2026-099',
        },
      }),
    };

    const { suggested, aiSuggested, warnings } = await suggestDocumentMetadata({
      fileName: 'archivo_sin_fecha.pdf',
      text: 'Contenido de prueba suficientemente largo para activar la sugerencia de metadatos por inteligencia artificial.',
      llmProvider,
      useAi: true,
    });

    expect(aiSuggested).toBe(true);
    expect(suggested.title).toBe('Guía de Homologación de Asignaturas');
    expect(suggested.sourceRef).toBe('RES-2026-099');
    expect(warnings.some((w) => w.includes('Sin fecha de vigencia'))).toBe(true);
  });

  it('detects likely new version matches and increments version labels', () => {
    const existing = [
      {
        id: 'doc-1',
        docCode: 'DOC-2026-0001',
        title: 'Reglamento de Matrícula Ordinaria y Extraordinaria',
        version: 'v1',
        status: 'vigente',
      },
      {
        id: 'doc-2',
        docCode: 'DOC-2026-0002',
        title: 'Calendario Académico 2026',
        version: 'v1',
        status: 'vigente',
      },
    ];

    const match = findLikelyVersionMatch('Reglamento de Matrícula Ordinaria 2026', existing);
    expect(match).not.toBeNull();
    expect(match.documentId).toBe('doc-1');
    expect(match.docCode).toBe('DOC-2026-0001');

    const noMatch = findLikelyVersionMatch('Manual de Laboratorios de Redes', existing);
    expect(noMatch).toBeNull();

    expect(nextDocumentVersion('v1')).toBe('v2');
    expect(nextDocumentVersion('1.0')).toBe('v2');
    expect(nextDocumentVersion(null)).toBe('v1');
  });

  it('chunks headingless multi-page PDFs preserving page numbers and detects Art. N markers', () => {
    const headinglessPages = [
      {
        page: 1,
        text: 'Primer párrafo de la página uno sobre requisitos administrativos del ITSI. '.repeat(
          25,
        ),
      },
      {
        page: 2,
        text: 'Segundo párrafo de la página dos sobre aranceles y formas de pago vigentes. '.repeat(
          25,
        ),
      },
      {
        page: 3,
        text: 'Tercer párrafo de la página tres sobre certificados y plazos de entrega. '.repeat(
          25,
        ),
      },
    ];
    const chunks = chunkDocument({ title: 'Guía General', pages: headinglessPages });
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks.some((c) => c.page === 1)).toBe(true);
    expect(chunks.some((c) => c.page === 2)).toBe(true);
    expect(chunks.some((c) => c.page === 3)).toBe(true);

    const articleChunks = chunkDocument({
      title: 'Reglamento',
      pages: [
        {
          page: 4,
          text: 'Art. 12.- Requisitos de matrícula ordinaria para estudiantes nuevos.\n\nArt. 13.- Plazo de matrícula extraordinaria con recargo.',
        },
      ],
    });
    expect(articleChunks.length).toBeGreaterThanOrEqual(1);
    expect(articleChunks[0].page).toBe(4);
  });

  it('builds a valid official Word .docx template, parses its metadata table, and rejects legacy .doc', async () => {
    const docxBuffer = buildOfficialDocxTemplate();
    expect(docxBuffer[0]).toBe(0x50); // ZIP 'P'
    expect(docxBuffer[1]).toBe(0x4b); // ZIP 'K'

    const extracted = await extractDocx(docxBuffer);
    expect(extracted.metadata.fromTemplate).toBe('true');
    expect(extracted.metadata.docType).toBe('instructivo');
    expect(extracted.metadata.validFrom).toBe('2026-01-15');
    expect(extracted.text).toContain('# 1. Descripción general del trámite');

    await expect(
      extractDocumentContent({ fileName: 'antiguo.doc', buffer: Buffer.from('legacy') }),
    ).rejects.toThrow(/formato antiguo \.doc/i);

    const quality = evaluateExtractionQuality({
      text: extracted.text,
      pages: extracted.pages,
      rawPageCount: 1,
    });
    expect(quality.level).toBe('buena');
  });

  it('normalizes custom/accented docType and flexible dates in .md templates without failing', async () => {
    expect(normalizeDocType('Información', 'Canales de atención', '')).toBe('instructivo');
    expect(normalizeDocType('Oferta Académica', 'Carreras del ITSI', '')).toBe('instructivo');
    expect(normalizeDocType('Reglamento', 'Normativa', '')).toBe('reglamento');

    const svc = createIngestionService({
      embeddingProvider: { modelName: 'test-embed', embed: vi.fn().mockResolvedValue([]) },
    });

    const mdContent = `---
doc_id: ITSI-CANALES-01
titulo: Canales de atención institucional
tipo: Información
version: 2026-01
fecha_emision: 15/01/2026
vigencia_desde: 01/02/2026
vigencia_hasta: ___
estado: Vigente
---

# Canales de atención

Atención presencial en secretaría de lunes a viernes de 08h00 a 17h00.
`;

    const prepared = await svc.prepareDocument({
      fileName: 'Canales de atencion.md',
      buffer: Buffer.from(mdContent, 'utf8'),
      skipEmbeddings: true,
    });

    expect(prepared.metadata.docType).toBe('instructivo');
    expect(prepared.metadata.status).toBe('vigente');
    expect(prepared.metadata.issuedOn).toBe('2026-01-15');
    expect(prepared.metadata.validFrom).toBe('2026-02-01');
    expect(prepared.metadata.validTo).toBeUndefined();
    expect(prepared.chunks.length).toBeGreaterThanOrEqual(1);
  });
});
