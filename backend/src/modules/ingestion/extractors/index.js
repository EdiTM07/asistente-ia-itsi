import { ValidationError } from '../../../core/errors/index.js';
import { validateFileSignature } from '../../../shared/http/middlewares/upload.js';
import { extractMarkdownOrText } from './md-txt.extractor.js';
import { extractPdf } from './pdf.extractor.js';
import { extractDocx } from './docx.extractor.js';

/**
 * Validates file signature and dispatches extraction based on file extension.
 * @param {{ fileName: string, buffer: Buffer }} input
 * @returns {Promise<{ ext: string, text: string, pages: Array<{ page: number | null, text: string }>, metadata: Record<string, string>, requiresOcr: boolean }>}
 */
export async function extractDocumentContent({ fileName, buffer }) {
  const ext = validateFileSignature(fileName, buffer);

  if (ext === '.md' || ext === '.txt') {
    const res = await extractMarkdownOrText(buffer);
    return { ext, ...res };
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
