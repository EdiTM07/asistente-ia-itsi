import { useState } from 'react';
import { Archive, Download, FileText, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Tabs } from '../../../../shared/components/ui/Tabs/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { ConfirmDialog } from '../../../../shared/components/ui/ConfirmDialog/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useDocuments } from '../../hooks/useDocuments.js';
import { useBulkUpload } from '../../hooks/useBulkUpload.js';
import { useSmartUpload } from '../../hooks/useSmartUpload.js';
import { DocumentUploadModal } from '../../components/DocumentUploadModal/index.js';
import { DocumentChunksModal } from '../../components/DocumentChunksModal/index.js';
import { BulkUploadWizard } from '../../components/BulkUploadWizard/index.js';
import { QuickUploadFlow } from '../../components/QuickUploadFlow/index.js';

const STATUS_OPTIONS = [
  { value: '', label: ES.admin.tickets.filterAll },
  { value: 'vigente', label: 'Vigente' },
  { value: 'derogado', label: 'Derogado' },
  { value: 'borrador', label: 'Borrador' },
];

export function DocumentsPage() {
  const [tab, setTab] = useState('list');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [chunksDocId, setChunksDocId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const docs = useDocuments({ search, status }, chunksDocId);
  const bulk = useBulkUpload();
  const smart = useSmartUpload();

  const handleUploadSingle = async (formData) => {
    setUploadError('');
    try {
      const res = await docs.uploadSingle.mutateAsync(formData);
      if (res?.requiresOcr) {
        setUploadError(
          res.message ||
            'El PDF parece escaneado (sin texto seleccionable) y requiere OCR antes de cargarse.',
        );
        return;
      }
      setUploadOpen(false);
      setToastMsg(
        res?.status === 'omitido'
          ? 'El documento ya existía sin cambios y fue omitido.'
          : ES.admin.documents.uploadedToast,
      );
    } catch (err) {
      const details = Array.isArray(err?.details)
        ? err.details.map((d) => `${d.field}: ${d.issue}`).join(' · ')
        : '';
      setUploadError([err?.message || ES.common.errorGeneric, details].filter(Boolean).join(' — '));
    }
  };

  const handleToggleStatus = async (doc) => {
    const next = doc.status === 'vigente' ? 'derogado' : 'vigente';
    await docs.updateStatus.mutateAsync({ id: doc.id, status: next });
    setToastMsg(ES.admin.documents.updatedToast);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await docs.remove.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
    setToastMsg(ES.admin.documents.deletedToast);
  };

  const handleReprocess = async (id) => {
    await docs.reprocess.mutateAsync(id);
    setToastMsg(ES.admin.documents.reprocessedToast);
  };

  const columns = [
    { key: 'code', header: ES.admin.documents.colCode, render: (r) => r.docCode || '—' },
    { key: 'title', header: ES.admin.documents.colTitle, render: (r) => r.title },
    { key: 'type', header: ES.admin.documents.colType, render: (r) => r.docType },
    {
      key: 'status',
      header: ES.admin.documents.colStatus,
      render: (r) => (
        <Badge variant={r.status === 'vigente' ? 'success' : 'warning'}>{r.status}</Badge>
      ),
    },
    { key: 'chunks', header: ES.admin.documents.colChunks, render: (r) => r.chunkCount ?? 0 },
    {
      key: 'actions',
      header: ES.admin.documents.colActions,
      render: (r) => {
        const isActive = r.status === 'vigente';
        return (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <button
              type="button"
              title={ES.admin.documents.viewChunks}
              aria-label={`${ES.admin.documents.viewChunks} ${r.title}`}
              onClick={() => setChunksDocId(r.id)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-itsi-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-itsi-300 transition-colors"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              title={isActive ? ES.admin.documents.repeal : ES.admin.documents.reactivate}
              aria-label={`${isActive ? ES.admin.documents.repeal : ES.admin.documents.reactivate} ${r.title}`}
              onClick={() => handleToggleStatus(r)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-300 dark:hover:bg-amber-950/50 dark:hover:text-amber-300 transition-colors"
            >
              {isActive ? (
                <Archive className="h-4 w-4" aria-hidden="true" />
              ) : (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              title={ES.admin.documents.reprocess}
              aria-label={`${ES.admin.documents.reprocess} ${r.title}`}
              onClick={() => handleReprocess(r.id)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-itsi-50 hover:text-itsi-700 dark:text-slate-300 dark:hover:bg-itsi-950/50 dark:hover:text-itsi-300 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              title={ES.admin.documents.deleteDoc}
              aria-label={`${ES.admin.documents.deleteDoc} ${r.title}`}
              onClick={() => setDeleteTarget(r)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 transition-colors"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            {ES.admin.documents.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {ES.admin.documents.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => docs.downloadTemplate('docx')}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Plantilla Word (.docx)</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => docs.downloadTemplate('doc')}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{ES.admin.documents.downloadDocTemplate}</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => setTab('upload')}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Subir PDF / DOCX</span>
          </Button>
        </div>
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'list', label: ES.admin.documents.tabList },
          { id: 'upload', label: 'Subir documentos (2 pasos)' },
          { id: 'bulk', label: 'Avanzado (manifiesto.csv / YAML)' },
        ]}
      />

      {tab === 'upload' ? (
        <Card>
          <QuickUploadFlow
            step={smart.step}
            useAi={smart.useAi}
            onUseAiChange={smart.setUseAi}
            rows={smart.rows}
            results={smart.results}
            isAnalyzing={smart.isAnalyzing}
            isUploading={smart.isUploading}
            progress={smart.progress}
            error={smart.error}
            onFilesPicked={smart.analyzeFiles}
            onUpdateRow={smart.updateRow}
            onApplyToAll={smart.applyToAll}
            onConfirmUpload={smart.confirmUpload}
            onUndoVersion={smart.undoSuperseded}
            onReset={smart.reset}
          />
        </Card>
      ) : tab === 'list' ? (
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Input
              label={ES.admin.documents.filterSearch}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label={ES.admin.documents.filterStatus}
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </div>
          <Table
            columns={columns}
            rows={docs.documents}
            getRowKey={(r) => r.id}
            emptyMessage={ES.admin.documents.empty}
          />
        </Card>
      ) : (
        <Card>
          <BulkUploadWizard
            step={bulk.step}
            files={bulk.files}
            onFilesChange={bulk.setFiles}
            manifestFile={bulk.manifestFile}
            onManifestChange={bulk.setManifestFile}
            previewItems={bulk.previewItems}
            onUpdatePreviewItem={bulk.updatePreviewItem}
            batchStatus={bulk.batchStatus}
            isBusy={bulk.isBusy}
            error={bulk.error}
            onPreview={bulk.runPreview}
            onStart={bulk.startBatch}
            onRetryFailed={bulk.retryFailed}
            onDownloadReport={bulk.downloadReport}
            onReset={bulk.reset}
          />
        </Card>
      )}

      <DocumentUploadModal
        isOpen={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          setUploadError('');
        }}
        isSubmitting={docs.uploadSingle.isPending}
        errorMessage={uploadError}
        onSubmit={handleUploadSingle}
      />

      <DocumentChunksModal
        isOpen={Boolean(chunksDocId)}
        onClose={() => setChunksDocId(null)}
        chunks={docs.chunks}
        isLoading={docs.isChunksLoading}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={ES.admin.documents.deleteConfirmTitle}
        message={ES.admin.documents.deleteConfirmBody}
        danger
        isLoading={docs.remove.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
