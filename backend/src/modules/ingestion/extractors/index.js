import path from 'node:path';
import { ValidationError } from '../../../core/errors/index.js';
import { validateFileSignature } from '../../../shared/http/middlewares/upload.js';
import { extractMarkdownOrText } from './md-txt.extractor.js';
import { extractPdf } from './pdf.extractor.js';
import { extractDocx } from './docx.extractor.js';

/**
 * Validates file signature (rejecting legacy `.doc`) and dispatches extraction by extension.
 * @param {{ fileName: string, buffer: Buffer }} input
 */
export async function extractDocumentContent({ fileName, buffer }) {
  const rawExt = path.extname(fileName || '').toLowerCase();
  if (rawExt === '.doc') {
    throw new ValidationError(
      'No se acepta el formato antiguo .doc. Guarda el archivo como .docx o .pdf e intenta nuevamente.',
      [{ field: 'file', issue: 'Formato .doc no permitido' }],
    );
  }

  const ext = validateFileSignature(fileName, buffer);

  if (ext === '.md' || ext === '.txt') {
    const res = await extractMarkdownOrText(buffer);
    return { ext, rawPageCount: 1, ...res };
  }
  if (ext === '.pdf') {
    const res = await extractPdf(buffer);
    return { ext, ...res };
  }
  if (ext === '.docx') {
    const res = await extractDocx(buffer);
    return { ext, ...res };
  }

  throw new ValidationError(`Formato no soportado para extracción: ${ext}`);
}
