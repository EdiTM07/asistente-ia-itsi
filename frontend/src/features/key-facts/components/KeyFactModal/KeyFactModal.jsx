import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function KeyFactModal({ isOpen, onClose, editingFact = null, isSaving = false, onSubmit }) {
  const [topic, setTopic] = useState('');
  const [factLabel, setFactLabel] = useState('');
  const [factValue, setFactValue] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTopic(editingFact?.topic || '');
      setFactLabel(editingFact?.factLabel || '');
      setFactValue(editingFact?.factValue || '');
      setValidFrom(editingFact?.validFrom || '');
      setValidTo(editingFact?.validTo || '');
    }
  }, [editingFact, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      topic: topic.trim(),
      factLabel: factLabel.trim(),
      factValue: factValue.trim(),
      validFrom: validFrom.trim() || null,
      validTo: validTo.trim() || null,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingFact ? ES.admin.keyFacts.modalEditTitle : ES.admin.keyFacts.modalCreateTitle}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label={ES.admin.keyFacts.fieldTopic}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          required
        />
        <Input
          label={ES.admin.keyFacts.fieldLabel}
          value={factLabel}
          onChange={(e) => setFactLabel(e.target.value)}
          required
        />
        <Input
          label={ES.admin.keyFacts.fieldValue}
          value={factValue}
          onChange={(e) => setFactValue(e.target.value)}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={ES.admin.keyFacts.fieldValidFrom}
            placeholder="2026-01-01"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
          />
          <Input
            label={ES.admin.keyFacts.fieldValidTo}
            placeholder="2026-12-31"
            value={validTo}
            onChange={(e) => setValidTo(e.target.value)}
          />
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            {ES.common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {ES.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

KeyFactModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  editingFact: PropTypes.object,
  isSaving: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
};
