import { useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { FileDropzone } from '../../../../shared/components/ui/FileDropzone/index.js';

const DOC_TYPES = [
  { value: 'reglamento', label: 'Reglamento' },
  { value: 'instructivo', label: 'Instructivo' },
  { value: 'formato', label: 'Formato' },
  { value: 'calendario', label: 'Calendario' },
  { value: 'arancel', label: 'Arancel' },
  { value: 'circular', label: 'Circular' },
  { value: 'faq', label: 'Preguntas frecuentes (FAQ)' },
];

function deriveMetadataFromFileName(fileName) {
  const base = String(fileName || '')
    .replace(/\.[^.]+$/, '')
    .trim();
  const title = base.slice(0, 200);
  const slug = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return {
    title,
    docCode: slug ? `DOC-${slug}` : 'DOC-001',
  };
}

export function DocumentUploadModal({
  isOpen,
  onClose,
  isSubmitting = false,
  errorMessage = '',
  onSubmit,
}) {
  const [file, setFile] = useState(null);
  const [docCode, setDocCode] = useState('');
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('instructivo');
  const [version, setVersion] = useState('1.0');
  const [validFrom, setValidFrom] = useState('');
  const [localError, setLocalError] = useState('');

  const handleFileSelected = (selected) => {
    const picked = selected[0] || null;
    setFile(picked);
    setLocalError('');
    if (picked) {
      const suggested = deriveMetadataFromFileName(picked.name);
      if (!title.trim()) setTitle(suggested.title);
      if (!docCode.trim()) setDocCode(suggested.docCode);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) return;

    const isMarkdown = /\.md$/i.test(file.name);
    if (!isMarkdown && (docCode.trim().length < 2 || title.trim().length < 3)) {
      setLocalError(
        'Para archivos PDF, DOCX, TXT o CSV debes indicar un código (mín. 2 caracteres) y un título (mín. 3 caracteres).',
      );
      return;
    }

    setLocalError('');
    const fd = new FormData();
    fd.append('file', file);
    if (docCode.trim()) fd.append('docCode', docCode.trim());
    if (title.trim()) fd.append('title', title.trim());
    fd.append('docType', docType);
    if (version.trim()) fd.append('version', version.trim());
    if (validFrom.trim()) fd.append('validFrom', validFrom.trim());
    onSubmit(fd);
  };

  const displayError = localError || errorMessage;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={ES.admin.documents.modalUploadTitle}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FileDropzone
          multiple={false}
          prompt={file ? file.name : ES.admin.documents.fieldFile}
          onFilesSelected={handleFileSelected}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Código del documento"
            placeholder="DOC-ITSI-001"
            value={docCode}
            onChange={(e) => setDocCode(e.target.value)}
            required={!file || !/\.md$/i.test(file.name)}
          />
          <Select
            label={ES.admin.documents.fieldType}
            options={DOC_TYPES}
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
          />
        </div>

        <Input
          label="Título del documento"
          placeholder="Ej. Reglamento de Matrícula ITSI"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required={!file || !/\.md$/i.test(file.name)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={ES.admin.documents.fieldVersion}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            required
          />
          <Input
            label={ES.admin.documents.fieldValidFrom}
            placeholder="2026-01-01"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
          />
        </div>

        {displayError ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {displayError}
          </p>
        ) : null}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {ES.common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={!file || isSubmitting}>
            {isSubmitting ? 'Subiendo e indexando...' : ES.admin.documents.uploadSingle}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

DocumentUploadModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
  errorMessage: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
};
