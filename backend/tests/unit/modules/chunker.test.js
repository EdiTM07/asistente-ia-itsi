import { describe, it, expect } from 'vitest';
import { chunkDocument } from '../../../src/modules/ingestion/chunker.js';
import { normalizeDocumentText } from '../../../src/shared/text/normalize-text.js';

describe('chunkDocument', () => {
  it('splits by Markdown headings and prefixes each chunk with [Title] > [Section]', () => {
    const md = [
      '## Requisitos',
      'El estudiante debe presentar copia de cédula, título de bachiller refrendado, fotografía tamaño carnet actualizada y comprobante de pago de matrícula ordinaria en la ventanilla de Secretaría General dentro del plazo establecido en el calendario académico institucional.',
      '',
      '## Plazos y fechas',
      'Las matrículas ordinarias se realizan durante las dos primeras semanas del periodo académico. Las matrículas extraordinarias tienen un recargo adicional y se habilitan únicamente durante la tercera semana previa solicitud formal en Secretaría.',
    ].join('\n');

    const chunks = chunkDocument({
      title: 'Matrícula Ordinaria',
      pages: [{ page: null, text: md }],
    });

    expect(chunks).toHaveLength(2);
    expect(chunks[0].section).toBe('Requisitos');
    expect(chunks[0].content.startsWith('[Matrícula Ordinaria] > [Requisitos]\n')).toBe(true);
    expect(chunks[1].section).toBe('Plazos y fechas');
    expect(chunks[1].content.startsWith('[Matrícula Ordinaria] > [Plazos y fechas]\n')).toBe(true);
  });

  it('splits by Article patterns (Art. N / Artículo N)', () => {
    const text = [
      'Artículo 12.- De la matrícula ordinaria.',
      'La matrícula ordinaria es el proceso regular mediante el cual el estudiante formaliza su inscripción en las asignaturas del periodo académico vigente cumpliendo todos los requisitos reglamentarios y financieros establecidos por el instituto.',
      '',
      'Art. 13 - De la matrícula extraordinaria.',
      'La matrícula extraordinaria procede dentro de los cinco días hábiles posteriores al cierre de la matrícula ordinaria, previo pago del arancel correspondiente y verificación de cupos disponibles en las carreras ofertadas.',
    ].join('\n');

    const chunks = chunkDocument({
      title: 'Reglamento Académico',
      pages: [{ page: 4, text }],
    });

    expect(chunks).toHaveLength(2);
    expect(chunks[0].section).toMatch(/Artículo 12/i);
    expect(chunks[0].page).toBe(4);
    expect(chunks[1].section).toMatch(/Art\. 13/i);
  });

  it('splits an oversized single paragraph with overlap and respects maxTokens', () => {
    const longParagraph = Array.from(
      { length: 220 },
      (_, i) => `requisito administrativo número ${i + 1} del trámite institucional`,
    ).join(' ');

    const chunks = chunkDocument({
      title: 'Instructivo Largo',
      pages: [{ page: null, text: longParagraph }],
      maxTokens: 500,
    });

    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.tokens).toBeLessThanOrEqual(550);
    }
  });

  it('merges chunks smaller than 40 tokens with the previous chunk', () => {
    const md = [
      '## Descripción',
      'Este instructivo detalla los pasos oficiales para solicitar certificados de matrícula, notas y promoción en Secretaría General del ITSI durante todo el periodo lectivo vigente.',
      '',
      '## Nota',
      'Trámite presencial.',
    ].join('\n');

    const chunks = chunkDocument({
      title: 'Certificados',
      pages: [{ page: null, text: md }],
    });

    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toContain('Trámite presencial.');
  });

  it('flattens Markdown tables into self-contained rows and returns [] for empty input', () => {
    const rawTable = [
      '| Concepto | Valor | Plazo |',
      '|---|---|---|',
      '| Certificado de matrícula | $5.00 | 48 horas |',
    ].join('\n');

    const normalized = normalizeDocumentText(rawTable);
    expect(normalized).toContain(
      '- Concepto: Certificado de matrícula, Valor: $5.00, Plazo: 48 horas',
    );
    expect(chunkDocument({ title: 'Vacío', pages: [] })).toEqual([]);
  });
});
