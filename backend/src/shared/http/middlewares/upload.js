import path from 'node:path';
import multer from 'multer';
import { ValidationError } from '../../../core/errors/index.js';

const ALLOWED_DOCUMENT_EXTENSIONS = new Set(['.md', '.txt', '.pdf', '.docx']);
const ALLOWED_CSV_EXTENSIONS = new Set(['.csv']);

/**
 * Sanitizes a filename keeping only letters, digits, spaces, and `. _ -`.
 * @param {string} originalName
 * @returns {string}
 */
export function sanitizeFileName(originalName) {
  const base = path.basename(originalName || 'documento');
  const cleaned = base
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ._-]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^\.+/, '');
  return cleaned || 'documento';
}

/**
 * Validates both file extension and real file signature (magic bytes).
 * Throws `ValidationError` if the extension is unsupported or does not match the payload bytes.
 * @param {string} fileName
 * @param {Buffer} buffer
 * @param {Set<string>} [allowedExtensions]
 * @returns {string} normalized lowercase extension (e.g. '.pdf')
 */
export function validateFileSignature(
  fileName,
  buffer,
  allowedExtensions = ALLOWED_DOCUMENT_EXTENSIONS,
) {
  const ext = path.extname(fileName || '').toLowerCase();
  if (!allowedExtensions.has(ext)) {
    throw new ValidationError(`Formato de archivo no permitido (${ext || 'sin extensión'}).`, [
      { field: 'file', issue: `Extensiones permitidas: ${[...allowedExtensions].join(', ')}` },
    ]);
  }

  if (!buffer || buffer.length === 0) {
    throw new ValidationError('El archivo enviado está vacío.', [
      { field: 'file', issue: 'Archivo vacío' },
    ]);
  }

  if (ext === '.pdf') {
    const header = buffer.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      throw new ValidationError('El archivo no corresponde a un PDF válido (firma incorrecta).', [
        { field: 'file', issue: 'Firma de archivo PDF inválida' },
      ]);
    }
  } else if (ext === '.docx') {
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07);
    if (!isZip) {
      throw new ValidationError('El archivo no corresponde a un DOCX válido (firma incorrecta).', [
        { field: 'file', issue: 'Firma de archivo DOCX inválida' },
      ]);
    }
  } else {
    // Text formats (.md, .txt, .csv): reject null bytes (binary payloads)
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    if (sample.includes(0x00)) {
      throw new ValidationError('El archivo de texto contiene datos binarios no válidos.', [
        { field: 'file', issue: 'Archivo binario detectado en formato de texto' },
      ]);
    }
  }

  return ext;
}

/**
 * Creates a memory-backed multer middleware for uploading a single document or CSV file.
 * @param {{ fieldName?: string, maxUploadMb?: number, allowedExtensions?: Set<string> }} [options]
 * @returns {import('express').RequestHandler}
 */
export function createSingleFileUpload({
  fieldName = 'file',
  maxUploadMb = 20,
  allowedExtensions = ALLOWED_DOCUMENT_EXTENSIONS,
} = {}) {
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxUploadMb * 1024 * 1024,
      files: 1,
    },
  }).single(fieldName);

  return (req, res, next) => {
    uploader(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new ValidationError(`El archivo supera el límite permitido de ${maxUploadMb} MB.`, [
              { field: fieldName, issue: `Máximo ${maxUploadMb} MB` },
            ]),
          );
        }
        return next(
          new ValidationError('No se pudo procesar el archivo adjunto.', [
            { field: fieldName, issue: err.message },
          ]),
        );
      }

      if (req.file) {
        try {
          validateFileSignature(req.file.originalname, req.file.buffer, allowedExtensions);
        } catch (validationErr) {
          return next(validationErr);
        }
      }

      return next();
    });
  };
}

/**
 * Creates a memory-backed multer middleware for bulk uploads (`files` + optional `manifest`).
 * Unlike single upload, per-file signature errors are validated per item so invalid files
 * do not abort the rest of the batch.
 * @param {{ maxUploadMb?: number, maxFiles?: number }} [options]
 * @returns {import('express').RequestHandler}
 */
export function createBulkUpload({ maxUploadMb = 20, maxFiles = 50 } = {}) {
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxUploadMb * 1024 * 1024,
      files: maxFiles + 1,
    },
  }).fields([
    { name: 'files', maxCount: maxFiles },
    { name: 'manifest', maxCount: 1 },
  ]);

  return (req, res, next) => {
    uploader(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new ValidationError(`Uno de los archivos supera el límite de ${maxUploadMb} MB.`, [
              { field: 'files', issue: `Máximo ${maxUploadMb} MB por archivo` },
            ]),
          );
        }
        return next(
          new ValidationError('No se pudieron procesar los archivos del lote.', [
            { field: 'files', issue: err.message },
          ]),
        );
      }
      return next();
    });
  };
}

export { ALLOWED_DOCUMENT_EXTENSIONS, ALLOWED_CSV_EXTENSIONS };
