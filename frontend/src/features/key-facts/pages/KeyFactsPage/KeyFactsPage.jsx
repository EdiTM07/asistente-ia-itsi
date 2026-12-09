import { useRef, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useKeyFacts } from '../../hooks/useKeyFacts.js';
import { KeyFactModal } from '../../components/KeyFactModal/index.js';

export function KeyFactsPage() {
  const { keyFacts, create, update, remove, importCsv } = useKeyFacts();
  const [modalOpen, setModalOpen] = useState(false);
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
    { key: 'topic', header: ES.admin.keyFacts.colTopic, render: (r) => r.topic },
    { key: 'label', header: ES.admin.keyFacts.colLabel, render: (r) => r.factLabel },
    { key: 'value', header: ES.admin.keyFacts.colValue, render: (r) => r.factValue },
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
          getRowKey={(r) => r.id}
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

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
