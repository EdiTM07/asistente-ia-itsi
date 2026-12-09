import { useRef, useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useKeyFacts } from '../../hooks/useKeyFacts.js';
import { KeyFactModal } from '../../components/KeyFactModal/index.js';
import { AiKeyFactsModal } from '../../components/AiKeyFactsModal/index.js';

export function KeyFactsPage() {
  const { keyFacts, documents, create, update, remove, importCsv, extractFromDoc } = useKeyFacts();
  const [modalOpen, setModalOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const csvInputRef = useRef(null);

  const handleSave = async (payload) => {
    if (editing) {
      await update.mutateAsync({ id: editing.id, payload });
    } else {
      await create.mutateAsync(payload);
    }
    setModalOpen(false);
    setEditing(null);
    setToastMsg(ES.admin.keyFacts.savedToast);
  };

  const handleInlineBlur = async (row, field, nextVal) => {
    const trimmed = nextVal.trim();
    if (!trimmed || trimmed === row[field]) return;
    await update.mutateAsync({ id: row.id, payload: { [field]: trimmed } });
    setToastMsg(ES.admin.keyFacts.savedToast);
  };

  const handleSaveAiApproved = async (factsList) => {
    for (const fact of factsList) {
      await create.mutateAsync(fact);
    }
    setToastMsg(`${factsList.length} dato(s) clave guardados tras revisión.`);
  };

  const handleDelete = async (id) => {
    await remove.mutateAsync(id);
    setToastMsg(ES.admin.keyFacts.deletedToast);
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importCsv.mutateAsync(file);
    e.target.value = '';
    setToastMsg(ES.admin.keyFacts.importedToast);
  };

  const columns = [
    {
      key: 'topic',
      header: ES.admin.keyFacts.colTopic,
      render: (r) => (
        <input
          type="text"
          defaultValue={r.topic}
          onBlur={(e) => handleInlineBlur(r, 'topic', e.target.value)}
          className="w-full min-w-[110px] rounded-md border border-transparent hover:border-slate-200 focus:border-itsi-500 bg-transparent px-1.5 py-1 text-sm focus:bg-white dark:focus:bg-slate-900"
        />
      ),
    },
    {
      key: 'label',
      header: ES.admin.keyFacts.colLabel,
      render: (r) => (
        <input
          type="text"
          defaultValue={r.factLabel}
          onBlur={(e) => handleInlineBlur(r, 'factLabel', e.target.value)}
          className="w-full min-w-[140px] rounded-md border border-transparent hover:border-slate-200 focus:border-itsi-500 bg-transparent px-1.5 py-1 text-sm focus:bg-white dark:focus:bg-slate-900"
        />
      ),
    },
    {
      key: 'value',
      header: ES.admin.keyFacts.colValue,
      render: (r) => (
        <input
          type="text"
          defaultValue={r.factValue}
          onBlur={(e) => handleInlineBlur(r, 'factValue', e.target.value)}
          className="w-full min-w-[160px] rounded-md border border-transparent hover:border-slate-200 focus:border-itsi-500 bg-transparent px-1.5 py-1 text-sm focus:bg-white dark:focus:bg-slate-900"
        />
      ),
    },
    {
      key: 'validity',
      header: ES.admin.keyFacts.colValidity,
      render: (r) => [r.validFrom, r.validTo].filter(Boolean).join(' → ') || '—',
    },
    {
      key: 'actions',
      header: ES.admin.keyFacts.colActions,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`${ES.common.edit} ${r.factLabel}`}
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`${ES.common.delete} ${r.factLabel}`}
            onClick={() => handleDelete(r.id)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            {ES.admin.keyFacts.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.keyFacts.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCsvFile}
          />
          <Button variant="secondary" size="sm" onClick={() => setAiOpen(true)}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Extraer con IA</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => csvInputRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{ES.admin.keyFacts.importCsv}</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{ES.admin.keyFacts.addFact}</span>
          </Button>
        </div>
      </div>

      <Card>
        <Table
          columns={columns}
          rows={keyFacts}
          getRowKey={(r) => `${r.id}-${r.updatedAt || r.factValue}`}
          emptyMessage={ES.admin.keyFacts.empty}
        />
      </Card>

      <KeyFactModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingFact={editing}
        isSaving={create.isPending || update.isPending}
        onSubmit={handleSave}
      />

      <AiKeyFactsModal
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        documents={documents}
        isExtracting={extractFromDoc.isPending}
        isSaving={create.isPending}
        onExtract={(docId) => extractFromDoc.mutateAsync(docId)}
        onSaveSelected={handleSaveAiApproved}
      />

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
