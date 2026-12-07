import { describe, it, expect } from 'vitest';
import { validateManifest } from '../../../src/modules/ingestion/manifest.validator.js';

describe('validateManifest', () => {
  it('accepts a valid manifest matching uploaded files', () => {
    const csv =
      'archivo,doc_code,titulo,tipo,version,fecha_emision,vigencia_desde,vigencia_hasta,estado,fuente_oficial\n' +
      'matricula.md,SEC-001,Matrícula ordinaria,instructivo,2026-02,2026-01-15,2026-02-01,2026-08-01,vigente,Res. 001\n';

    const { byFileName, manifestErrors } = validateManifest(csv, ['matricula.md']);

    expect(manifestErrors).toEqual([]);
    const entry = byFileName.get('matricula.md');
    expect(entry.errors).toEqual([]);
    expect(entry.metadata).toMatchObject({
      docCode: 'SEC-001',
      title: 'Matrícula ordinaria',
      docType: 'instructivo',
      version: '2026-02',
      status: 'vigente',
    });
  });

  it('detects missing columns, invalid tipo/dates, missing files, and duplicate doc_code+version', () => {
    const badCols = validateManifest('archivo,titulo\na.md,Hola\n', ['a.md']);
    expect(badCols.manifestErrors.length).toBeGreaterThanOrEqual(3);

    const csv = [
      'archivo,doc_code,titulo,tipo,version,vigencia_desde,vigencia_hasta,estado',
      'a.md,DOC-1,Doc A,tipo_invalido,1.0,2026-05-01,2026-04-01,vigente',
      'b.md,DOC-1,Doc B,instructivo,1.0,2026-01-01,,vigente',
      'missing.md,DOC-2,Doc C,circular,1.0,2026-01-01,,vigente',
    ].join('\n');

    const { byFileName, manifestErrors } = validateManifest(csv, ['a.md', 'b.md']);
    expect(manifestErrors.some((e) => e.includes('missing.md'))).toBe(true);
    expect(byFileName.get('a.md').errors.some((e) => e.includes('Tipo no permitido'))).toBe(true);
    expect(byFileName.get('a.md').errors.some((e) => e.includes('vigencia_hasta'))).toBe(true);
    expect(byFileName.get('b.md').errors.some((e) => e.includes('Duplicado'))).toBe(true);
  });
});
