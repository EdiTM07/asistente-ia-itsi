import { useState } from 'react';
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
import { DocumentUploadModal } from '../../components/DocumentUploadModal/index.js';
import { DocumentChunksModal } from '../../components/DocumentChunksModal/index.js';
import { BulkUploadWizard } from '../../components/BulkUploadWizard/index.js';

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
  const [chunksDocId, setChunksDocId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const docs = useDocuments({ search, status }, chunksDocId);
  const bulk = useBulkUpload();

  const handleUploadSingle = async (formData) => {
    await docs.uploadSingle.mutateAsync(formData);
    setUploadOpen(false);
    setToastMsg(ES.admin.documents.uploadedToast);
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
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setChunksDocId(r.id)}>
            {ES.admin.documents.viewChunks}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => handleToggleStatus(r)}>
            {r.status === 'vigente' ? ES.admin.documents.repeal : ES.admin.documents.reactivate}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => handleReprocess(r.id)}>
            {ES.admin.documents.reprocess}
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>
            {ES.admin.documents.deleteDoc}
          </Button>
        </div>
      ),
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
          <Button variant="ghost" size="sm" onClick={() => docs.downloadTemplate('doc')}>
            {ES.admin.documents.downloadDocTemplate}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => docs.downloadTemplate('manifest')}>
            {ES.admin.documents.downloadManifestTemplate}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
            {ES.admin.documents.uploadSingle}
          </Button>
        </div>
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'list', label: ES.admin.documents.tabList },
          { id: 'bulk', label: ES.admin.documents.tabBulk },
        ]}
      />

      {tab === 'list' ? (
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
        onClose={() => setUploadOpen(false)}
        isSubmitting={docs.uploadSingle.isPending}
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
