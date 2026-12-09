import { useState } from 'react';
import PropTypes from 'prop-types';
import { Sparkles } from 'lucide-react';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';

export function AiKeyFactsModal({
  isOpen,
  onClose,
  documents,
  isExtracting = false,
  isSaving = false,
  onExtract,
  onSaveSelected,
}) {
  const [selectedDocId, setSelectedDocId] = useState('');
  const [proposed, setProposed] = useState([]);
  const [error, setError] = useState('');

  const docOptions = documents.map((d) => ({
    value: d.id,
    label: `${d.docCode} · ${d.title}`,
  }));

  const handleExtract = async () => {
    if (!selectedDocId) return;
    setError('');
    try {
      const res = await onExtract(selectedDocId);
      const list = (res?.facts || []).map((f, i) => ({
        ...f,
        _key: `${i}-${f.factLabel}`,
        approved: true,
      }));
      setProposed(list);
      if (list.length === 0) {
        setError('La IA no detectó datos clave concretos en este documento.');
      }
    } catch (err) {
      setError(err?.message || 'Error al extraer datos clave con IA.');
    }
  };

  const updateItem = (idx, patch) => {
    setProposed((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleConfirm = async () => {
    const approved = proposed.filter((p) => p.approved && p.topic && p.factLabel && p.factValue);
    if (approved.length === 0) return;
    await onSaveSelected(
      approved.map((a) => ({
        documentId: selectedDocId || null,
        topic: a.topic.trim(),
        factLabel: a.factLabel.trim(),
        factValue: a.factValue.trim(),
        validFrom: a.validFrom?.trim() || null,
      })),
    );
    setProposed([]);
    onClose();
  };

  const approvedCount = proposed.filter((p) => p.approved).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Extracción asistida por IA (revisión humana obligatoria)"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="flex-1">
            <Select
              label="Documento vigente"
              placeholder="Selecciona un documento..."
              options={docOptions}
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={!selectedDocId || isExtracting}
            onClick={handleExtract}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{isExtracting ? 'Analizando...' : 'Proponer datos clave'}</span>
          </Button>
        </div>

        {error ? (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}

        {proposed.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="info">Sugerido por IA · Revisa y edita antes de guardar</Badge>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {proposed.map((item, idx) => (
                <div
                  key={item._key}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700"
                >
                  <label className="sm:col-span-1 flex justify-center">
                    <input
                      type="checkbox"
                      checked={item.approved}
                      onChange={(e) => updateItem(idx, { approved: e.target.checked })}
                    />
                  </label>
                  <input
                    type="text"
                    value={item.topic}
                    onChange={(e) => updateItem(idx, { topic: e.target.value })}
                    className="sm:col-span-3 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={item.factLabel}
                    onChange={(e) => updateItem(idx, { factLabel: e.target.value })}
                    className="sm:col-span-4 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={item.factValue}
                    onChange={(e) => updateItem(idx, { factValue: e.target.value })}
                    className="sm:col-span-4 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose} disabled={isSaving}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                disabled={approvedCount === 0 || isSaving}
                onClick={handleConfirm}
              >
                Guardar aprobados ({approvedCount})
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

AiKeyFactsModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  documents: PropTypes.array.isRequired,
  isExtracting: PropTypes.bool,
  isSaving: PropTypes.bool,
  onExtract: PropTypes.func.isRequired,
  onSaveSelected: PropTypes.func.isRequired,
};
