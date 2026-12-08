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

export function DocumentUploadModal({ isOpen, onClose, isSubmitting = false, onSubmit }) {
  const [file, setFile] = useState(null);
  const [docCode, setDocCode] = useState('');
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('instructivo');
  const [version, setVersion] = useState('1.0');
  const [validFrom, setValidFrom] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    if (docCode.trim()) fd.append('docCode', docCode.trim());
    if (title.trim()) fd.append('title', title.trim());
    fd.append('docType', docType);
    if (version.trim()) fd.append('version', version.trim());
    if (validFrom.trim()) fd.append('validFrom', validFrom.trim());
    onSubmit(fd);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={ES.admin.documents.modalUploadTitle}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FileDropzone
          multiple={false}
          prompt={file ? file.name : ES.admin.documents.fieldFile}
          onFilesSelected={(selected) => setFile(selected[0] || null)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={ES.admin.documents.fieldCode}
            placeholder="SEC-001"
            value={docCode}
            onChange={(e) => setDocCode(e.target.value)}
          />
          <Select
            label={ES.admin.documents.fieldType}
            options={DOC_TYPES}
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
          />
        </div>

        <Input
          label={ES.admin.documents.fieldTitle}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={ES.admin.documents.fieldVersion}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
          />
          <Input
            label={ES.admin.documents.fieldValidFrom}
            placeholder="2026-01-01"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {ES.common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={!file || isSubmitting}>
            {ES.admin.documents.uploadSingle}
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
  onSubmit: PropTypes.func.isRequired,
};
