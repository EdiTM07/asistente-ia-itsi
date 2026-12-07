import { describe, it, expect } from 'vitest';
import { extractDocumentContent } from '../../../src/modules/ingestion/extractors/index.js';
import { parseCsvRecords } from '../../../src/modules/ingestion/extractors/csv.extractor.js';
import { ValidationError } from '../../../src/core/errors/index.js';
import { buildMinimalDocx, buildMinimalPdf } from '../../fixtures/sample-files.js';

describe('document extractors', () => {
  it('extracts Markdown with YAML frontmatter metadata', async () => {
    const md = [
      '---',
      'doc_id: SEC-REQ-001',
      'titulo: Requisitos de matrícula',
      'tipo: instructivo',
      'version: 2026-02',
      'vigencia_desde: 2026-02-01',
      'estado: vigente',
      '---',
      '# Requisitos',
      'Presentar cédula y título de bachiller.',
    ].join('\n');

    const res = await extractDocumentContent({
      fileName: 'matricula.md',
      buffer: Buffer.from(md, 'utf8'),
    });

    expect(res.requiresOcr).toBe(false);
    expect(res.metadata).toMatchObject({
      docCode: 'SEC-REQ-001',
      title: 'Requisitos de matrícula',
      docType: 'instructivo',
      version: '2026-02',
      validFrom: '2026-02-01',
      status: 'vigente',
    });
    expect(res.text).toContain('Presentar cédula y título de bachiller.');
  });

  it('extracts selectable text from PDF and preserves page number', async () => {
    const pdfBuf = buildMinimalPdf(
      'Requisitos oficiales de matricula ordinaria del Instituto Tecnologico Superior Ibarra.',
    );

    const res = await extractDocumentContent({
      fileName: 'reglamento.pdf',
      buffer: pdfBuf,
    });

    expect(res.requiresOcr).toBe(false);
    expect(res.pages).toHaveLength(1);
    expect(res.pages[0].page).toBe(1);
    expect(res.text).toContain('Instituto Tecnologico Superior Ibarra');
  });

  it('flags scanned PDFs without selectable text as requiresOcr=true', async () => {
    const scannedPdf = buildMinimalPdf('');
    const res = await extractDocumentContent({
      fileName: 'escaneado.pdf',
      buffer: scannedPdf,
    });

    expect(res.requiresOcr).toBe(true);
    expect(res.pages).toEqual([]);
  });

  it('extracts text from a valid DOCX buffer via mammoth', async () => {
    const docxBuf = buildMinimalDocx([
      'Instructivo de Certificados',
      'El trámite de certificado de matrícula tarda 48 horas hábiles.',
    ]);

    const res = await extractDocumentContent({
      fileName: 'certificados.docx',
      buffer: docxBuf,
    });

    expect(res.requiresOcr).toBe(false);
    expect(res.text).toContain('Instructivo de Certificados');
    expect(res.text).toContain('48 horas hábiles');
  });

  it('rejects files whose signature does not match extension', async () => {
    await expect(
      extractDocumentContent({
        fileName: 'fake.pdf',
        buffer: Buffer.from('not a real pdf', 'utf8'),
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('parses key_facts CSV with BOM and quoted commas', () => {
    const csv =
      '\uFEFFdoc_code,tema,etiqueta,valor,vigencia_desde,vigencia_hasta\n' +
      'FIN-001,matrícula,"costo, arancel",$45.00,2026-02-01,\n';

    const { headers, rows } = parseCsvRecords(csv);
    expect(headers).toEqual([
      'doc_code',
      'tema',
      'etiqueta',
      'valor',
      'vigencia_desde',
      'vigencia_hasta',
    ]);
    expect(rows).toEqual([
      {
        doc_code: 'FIN-001',
        tema: 'matrícula',
        etiqueta: 'costo, arancel',
        valor: '$45.00',
        vigencia_desde: '2026-02-01',
        vigencia_hasta: '',
      },
    ]);
  });
});
