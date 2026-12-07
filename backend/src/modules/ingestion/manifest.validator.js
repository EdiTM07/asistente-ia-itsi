import { parseCsvRecords } from './extractors/csv.extractor.js';

const REQUIRED_COLUMNS = ['archivo', 'doc_code', 'titulo', 'tipo', 'version'];
const ALLOWED_TYPES = new Set([
  'reglamento',
  'instructivo',
  'formato',
  'calendario',
  'arancel',
  'circular',
  'faq',
]);
const ALLOWED_STATUSES = new Set(['vigente', 'derogado', 'borrador']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a `manifiesto.csv` buffer/string against section 10.4 rules.
 * @param {Buffer | string} manifestInput
 * @param {string[]} uploadedFileNames
 * @returns {{ byFileName: Map<string, { metadata: Record<string, string>, errors: string[] }>, manifestErrors: string[] }}
 */
export function validateManifest(manifestInput, uploadedFileNames = []) {
  const raw = Buffer.isBuffer(manifestInput)
    ? manifestInput.toString('utf8')
    : String(manifestInput || '');

  const { headers, rows } = parseCsvRecords(raw);
  const manifestErrors = [];
  /** @type {Map<string, { metadata: Record<string, string>, errors: string[] }>} */
  const byFileName = new Map();

  for (const col of REQUIRED_COLUMNS) {
    if (!headers.includes(col)) {
      manifestErrors.push(`Falta la columna obligatoria "${col}" en manifiesto.csv.`);
    }
  }

  if (manifestErrors.length > 0) {
    return { byFileName, manifestErrors };
  }

  const uploadedSet = new Set(uploadedFileNames.map((n) => n.toLowerCase()));
  const seenCodeVersion = new Set();

  rows.forEach((row, index) => {
    const rowNum = index + 2;
    const rowErrors = [];
    const fileName = (row.archivo || '').trim();
    const docCode = (row.doc_code || '').trim();
    const title = (row.titulo || '').trim();
    const docType = (row.tipo || '').trim().toLowerCase();
    const version = (row.version || '').trim();
    const status = (row.estado || 'vigente').trim().toLowerCase();
    const issuedOn = (row.fecha_emision || '').trim();
    const validFrom = (row.vigencia_desde || '').trim();
    const validTo = (row.vigencia_hasta || '').trim();
    const sourceRef = (row.fuente_oficial || '').trim();

    if (!fileName) {
      manifestErrors.push(`Fila ${rowNum}: falta el nombre de archivo.`);
      return;
    }

    if (uploadedFileNames.length > 0 && !uploadedSet.has(fileName.toLowerCase())) {
      manifestErrors.push(`Fila ${rowNum}: el archivo "${fileName}" no fue incluido en la carga.`);
    }

    if (!docCode) {
      rowErrors.push('Falta doc_code en manifiesto.');
    }
    if (!title) {
      rowErrors.push('Falta titulo en manifiesto.');
    }
    if (!ALLOWED_TYPES.has(docType)) {
      rowErrors.push(`Tipo no permitido ("${docType || 'vacío'}").`);
    }
    if (!version) {
      rowErrors.push('Falta version en manifiesto.');
    }
    if (!ALLOWED_STATUSES.has(status)) {
      rowErrors.push(`Estado no permitido ("${status}").`);
    }

    if (issuedOn && !DATE_REGEX.test(issuedOn)) {
      rowErrors.push('fecha_emision debe tener formato YYYY-MM-DD.');
    }
    if (validFrom && !DATE_REGEX.test(validFrom)) {
      rowErrors.push('vigencia_desde debe tener formato YYYY-MM-DD.');
    }
    if (validTo && !DATE_REGEX.test(validTo)) {
      rowErrors.push('vigencia_hasta debe tener formato YYYY-MM-DD.');
    }
    if (validFrom && validTo && DATE_REGEX.test(validFrom) && DATE_REGEX.test(validTo)) {
      if (validTo < validFrom) {
        rowErrors.push('vigencia_hasta debe ser mayor o igual a vigencia_desde.');
      }
    }

    if (docCode && version) {
      const key = `${docCode.toLowerCase()}::${version.toLowerCase()}`;
      if (seenCodeVersion.has(key)) {
        rowErrors.push(`Duplicado doc_code+version (${docCode} / ${version}) en el manifiesto.`);
      } else {
        seenCodeVersion.add(key);
      }
    }

    /** @type {Record<string, string>} */
    const metadata = {
      docCode,
      title,
      docType,
      version,
      status,
    };
    if (issuedOn) metadata.issuedOn = issuedOn;
    if (validFrom) metadata.validFrom = validFrom;
    if (validTo) metadata.validTo = validTo;
    if (sourceRef) metadata.sourceRef = sourceRef;

    byFileName.set(fileName.toLowerCase(), { metadata, errors: rowErrors });
  });

  return { byFileName, manifestErrors };
}
