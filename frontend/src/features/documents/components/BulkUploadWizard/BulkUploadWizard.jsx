import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { FileDropzone } from '../../../../shared/components/ui/FileDropzone/index.js';
import { ProgressBar } from '../../../../shared/components/ui/ProgressBar/index.js';

const ITEM_VARIANT = {
  listo: 'success',
  completado: 'success',
  omitido: 'neutral',
  en_cola: 'warning',
  pendiente: 'warning',
  leyendo: 'info',
  dividiendo: 'info',
  embeddings: 'info',
  guardando: 'info',
  procesando: 'info',
  error: 'error',
  fallido: 'error',
};

const ITEM_LABEL = {
  listo: 'Listo',
  completado: 'Completado',
  omitido: 'Omitido',
  en_cola: 'En cola',
  pendiente: 'Pendiente',
  leyendo: 'Leyendo...',
  dividiendo: 'Dividiendo...',
  embeddings: 'Indexando IA...',
  guardando: 'Guardando...',
  procesando: 'Procesando...',
  error: 'Error',
  fallido: 'Fallido',
};

export function BulkUploadWizard({
  step,
  files,
  onFilesChange,
  manifestFile,
  onManifestChange,
  previewItems,
  onUpdatePreviewItem,
  batchStatus,
  isBusy = false,
  error = '',
  onPreview,
  onStart,
  onRetryFailed,
  onDownloadReport,
  onReset,
}) {
  const batch = batchStatus?.batch || null;
  const summary = batch?.summary || null;
  const items = batchStatus?.items || [];
  const totalCount = batch?.total ?? batch?.totalFiles ?? items.length;
  const okCount = summary?.ready ?? batch?.processedFiles ?? 0;
  const skippedCount = summary?.omitted ?? batch?.skippedFiles ?? 0;
  const failedCount = summary?.error ?? batch?.failedFiles ?? 0;
  const doneCount = okCount + skippedCount + failedCount;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        {[ES.admin.bulk.step1, ES.admin.bulk.step2, ES.admin.bulk.step3].map((label, idx) => (
          <span
            key={label}
            className={`rounded-full px-3 py-1 ${
              step === idx + 1
                ? 'bg-itsi-700 text-white dark:bg-itsi-500 dark:text-slate-950'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {label}
          </span>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FileDropzone
              multiple
              accept=".pdf,.docx,.md,.txt"
              prompt={
                files.length > 0
                  ? `${files.length} documento(s) seleccionado(s)`
                  : 'Documentos (.md con YAML, .pdf, .docx, .txt)'
              }
              hint="Solo documentos (PDF, DOCX, MD, TXT). No subas el manifiesto CSV aquí."
              onFilesSelected={(selected) =>
                onFilesChange(selected.filter((f) => /\.(pdf|docx|md|txt)$/i.test(f.name)))
              }
            />
            <FileDropzone
              accept=".csv"
              multiple={false}
              prompt={manifestFile ? manifestFile.name : ES.admin.bulk.dropManifestLabel}
              hint="Solo archivo manifiesto.csv (opcional)."
              onFilesSelected={(list) => {
                const csv = list.find((f) => /\.csv$/i.test(f.name)) || null;
                onManifestChange(csv);
              }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={files.length === 0 || isBusy} onClick={onPreview}>
              {ES.admin.bulk.previewButton}
            </Button>
            {previewItems.length > 0 ? (
              <Button variant="primary" disabled={isBusy} onClick={onStart}>
                {ES.admin.bulk.startButton}
              </Button>
            ) : null}
          </div>

          {previewItems.length > 0 ? (
            <div className="w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-3 py-2 text-left">{ES.admin.bulk.colFile}</th>
                    <th className="px-3 py-2 text-left">{ES.admin.bulk.colTitle}</th>
                    <th className="px-3 py-2 text-left">{ES.admin.bulk.colCode}</th>
                    <th className="px-3 py-2 text-left">{ES.admin.bulk.colValidation}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {previewItems.map((item) => (
                    <tr key={item.fileName}>
                      <td className="px-3 py-2 font-medium">{item.fileName}</td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={item.metadata?.title || ''}
                          onChange={(e) =>
                            onUpdatePreviewItem(item.fileName, { title: e.target.value })
                          }
                          className="w-full min-w-[140px] rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={item.metadata?.docCode || ''}
                          onChange={(e) =>
                            onUpdatePreviewItem(item.fileName, { docCode: e.target.value })
                          }
                          className="w-28 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2">
                        {(() => {
                          const isOk = item.status === 'ok' || (!item.status && item.valid);
                          const isWarn = item.status === 'advertencia';
                          const variant = isOk ? 'success' : isWarn ? 'warning' : 'error';
                          const badgeText = isOk
                            ? ES.admin.bulk.validOk
                            : isWarn
                              ? 'Advertencia'
                              : ES.admin.bulk.validError;
                          const reasonText =
                            Array.isArray(item.reasons) && item.reasons.length > 0
                              ? item.reasons.join(' · ')
                              : item.error || '';
                          return (
                            <div className="space-y-1">
                              <Badge variant={variant}>{badgeText}</Badge>
                              {reasonText ? (
                                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                                  {reasonText}
                                </p>
                              ) : null}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      {step >= 2 ? (
        <div className="space-y-4">
          <ProgressBar
            value={step === 3 ? 100 : progressPct}
            label={step === 3 ? ES.admin.bulk.reportTitle : ES.admin.bulk.processingTitle}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-slate-500">{ES.admin.bulk.summaryTotal}</p>
              <p className="text-lg font-bold">{totalCount}</p>
            </div>
            <div className="rounded-lg border border-emerald-200 p-2.5 dark:border-emerald-900">
              <p className="text-emerald-700 dark:text-emerald-300">{ES.admin.bulk.summaryOk}</p>
              <p className="text-lg font-bold">{okCount}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-slate-500">{ES.admin.bulk.summarySkipped}</p>
              <p className="text-lg font-bold">{skippedCount}</p>
            </div>
            <div className="rounded-lg border border-rose-200 p-2.5 dark:border-rose-900">
              <p className="text-rose-700 dark:text-rose-300">{ES.admin.bulk.summaryFailed}</p>
              <p className="text-lg font-bold">{failedCount}</p>
            </div>
          </div>

          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {items.map((it) => {
              const detailText = it.message || it.errorMessage || '';
              const isErr = it.status === 'error' || it.status === 'fallido';
              return (
                <div
                  key={it.id || it.fileName}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{it.fileName}</p>
                    {detailText ? (
                      <p
                        className={`text-[11px] ${
                          isErr
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {detailText}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={ITEM_VARIANT[it.status] || 'neutral'}>
                    {ITEM_LABEL[it.status] || it.status}
                  </Badge>
                </div>
              );
            })}
          </div>

          {step === 3 ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={onDownloadReport}>
                {ES.admin.bulk.downloadReport}
              </Button>
              {failedCount > 0 ? (
                <Button variant="secondary" disabled={isBusy} onClick={onRetryFailed}>
                  {ES.admin.bulk.retryFailed}
                </Button>
              ) : null}
              <Button variant="ghost" onClick={onReset}>
                {ES.admin.bulk.newBatchButton}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

BulkUploadWizard.propTypes = {
  step: PropTypes.number.isRequired,
  files: PropTypes.array.isRequired,
  onFilesChange: PropTypes.func.isRequired,
  manifestFile: PropTypes.object,
  onManifestChange: PropTypes.func.isRequired,
  previewItems: PropTypes.array.isRequired,
  onUpdatePreviewItem: PropTypes.func.isRequired,
  batchStatus: PropTypes.object,
  isBusy: PropTypes.bool,
  error: PropTypes.string,
  onPreview: PropTypes.func.isRequired,
  onStart: PropTypes.func.isRequired,
  onRetryFailed: PropTypes.func.isRequired,
  onDownloadReport: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
};
