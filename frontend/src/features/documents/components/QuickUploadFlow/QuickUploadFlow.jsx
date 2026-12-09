import { useState } from 'react';
import PropTypes from 'prop-types';
import { AlertTriangle, CheckCircle2, Eye, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { FileDropzone } from '../../../../shared/components/ui/FileDropzone/index.js';
import { ProgressBar } from '../../../../shared/components/ui/ProgressBar/index.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';

const DOC_TYPES = [
  { value: 'reglamento', label: 'Reglamento' },
  { value: 'instructivo', label: 'Instructivo' },
  { value: 'formato', label: 'Formato' },
  { value: 'calendario', label: 'Calendario' },
  { value: 'arancel', label: 'Arancel' },
  { value: 'circular', label: 'Circular' },
  { value: 'faq', label: 'FAQ' },
];

const QUALITY_BADGE = {
  buena: { variant: 'success', label: 'Calidad buena' },
  media: { variant: 'warning', label: 'Calidad media' },
  baja: { variant: 'error', label: 'Calidad baja' },
};

export function QuickUploadFlow({
  step,
  useAi,
  onUseAiChange,
  rows,
  results,
  isAnalyzing,
  isUploading,
  progress,
  error,
  onFilesPicked,
  onUpdateRow,
  onApplyToAll,
  onConfirmUpload,
  onUndoVersion,
  onReset,
}) {
  const [bulkType, setBulkType] = useState('instructivo');
  const [bulkValidFrom, setBulkValidFrom] = useState('');
  const [inspectRow, setInspectRow] = useState(null);

  const selectedCount = rows.filter((r) => r.selected && !r.error && !r.requiresOcr).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span
          className={`rounded-full px-3 py-1 ${
            step === 1
              ? 'bg-itsi-700 text-white dark:bg-itsi-500 dark:text-slate-950'
              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          1. Seleccionar PDF / DOCX
        </span>
        <span
          className={`rounded-full px-3 py-1 ${
            step === 2
              ? 'bg-itsi-700 text-white dark:bg-itsi-500 dark:text-slate-950'
              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          2. Revisión rápida y confirmar
        </span>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      ) : null}

      {step === 1 ? (
        <div className="space-y-3">
          <FileDropzone
            multiple
            accept=".pdf,.docx,.md,.txt"
            disabled={isAnalyzing}
            prompt={
              isAnalyzing
                ? 'Analizando archivos y generando sugerencias...'
                : 'Arrastra o selecciona uno o varios PDF / DOCX (sin preparar metadatos)'
            }
            hint="No se acepta .doc antiguo. El código (DOC-AAAA-NNNN), título y tipo se sugieren automáticamente."
            onFilesSelected={(picked) => onFilesPicked(picked, useAi)}
          />

          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => onUseAiChange(e.target.checked)}
            />
            <Sparkles className="h-4 w-4 text-itsi-600" aria-hidden="true" />
            <span>Usar IA (primera página) para sugerir título, tipo y resolución</span>
          </label>
        </div>
      ) : null}

      {step === 2 && results.length === 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <label className="block font-medium mb-1">Tipo para todos</label>
              <select
                value={bulkType}
                onChange={(e) => setBulkType(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Vigencia desde (opcional)</label>
              <input
                type="date"
                value={bulkValidFrom}
                onChange={(e) => setBulkValidFrom(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onApplyToAll({ docType: bulkType, validFrom: bulkValidFrom })}
            >
              Aplicar a todos
            </Button>
          </div>

          <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60">
                <tr>
                  <th className="px-3 py-2 text-left">Archivo / Calidad</th>
                  <th className="px-3 py-2 text-left">Título sugerido</th>
                  <th className="px-3 py-2 text-left">Tipo</th>
                  <th className="px-3 py-2 text-left">Vigencia / Resolución</th>
                  <th className="px-3 py-2 text-center">Vista previa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r) => {
                  const qBadge = r.extractionQuality
                    ? QUALITY_BADGE[r.extractionQuality.level] || QUALITY_BADGE.media
                    : null;
                  return (
                    <tr key={r.fileName} className="align-top">
                      <td className="px-3 py-2.5 space-y-1 max-w-[210px]">
                        <p className="font-semibold text-slate-900 dark:text-slate-100 break-words">
                          {r.fileName}
                        </p>
                        {r.error || r.requiresOcr ? (
                          <Badge variant="error">{r.error || 'Requiere OCR'}</Badge>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {qBadge ? (
                              <Badge variant={qBadge.variant}>
                                {qBadge.label} ({r.extractionQuality.charsPerPage} car/pág)
                              </Badge>
                            ) : null}
                            {r.aiSuggested ? <Badge variant="info">Sugerido por IA</Badge> : null}
                          </div>
                        )}
                        {r.versionMatch ? (
                          <label className="mt-1 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-[11px] text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                            <input
                              type="checkbox"
                              checked={r.confirmNewVersion}
                              onChange={(e) =>
                                onUpdateRow(r.fileName, { confirmNewVersion: e.target.checked })
                              }
                            />
                            <span>
                              ¿Nueva versión de «{r.versionMatch.title}» ({r.versionMatch.version})?
                            </span>
                          </label>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          disabled={Boolean(r.error || r.requiresOcr)}
                          value={r.title}
                          onChange={(e) => onUpdateRow(r.fileName, { title: e.target.value })}
                          className="w-full min-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                        />
                        {!r.validFrom && !r.error && !r.requiresOcr ? (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Sin fecha de vigencia (se usará fecha de carga)</span>
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          disabled={Boolean(r.error || r.requiresOcr)}
                          value={r.docType}
                          onChange={(e) => onUpdateRow(r.fileName, { docType: e.target.value })}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          {DOC_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5 space-y-1.5">
                        <input
                          type="date"
                          disabled={Boolean(r.error || r.requiresOcr)}
                          value={r.validFrom}
                          onChange={(e) => onUpdateRow(r.fileName, { validFrom: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          placeholder="Resolución (opcional)"
                          disabled={Boolean(r.error || r.requiresOcr)}
                          value={r.sourceRef}
                          onChange={(e) => onUpdateRow(r.fileName, { sourceRef: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          title="Ver texto y fragmentos"
                          onClick={() => setInspectRow(r)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {isUploading ? (
            <ProgressBar value={progress} label="Cargando e indexando documentos..." />
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={selectedCount === 0 || isUploading}
              onClick={onConfirmUpload}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Confirmar y subir ({selectedCount})</span>
            </Button>
            <Button variant="secondary" disabled={isUploading} onClick={onReset}>
              Volver
            </Button>
          </div>
        </div>
      ) : null}

      {results.length > 0 ? (
        <div className="space-y-3">
          {results.map((r) => (
            <div
              key={r.fileName}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-4 w-4 ${r.ok ? 'text-emerald-600' : 'text-rose-600'}`}
                  aria-hidden="true"
                />
                <span className="font-semibold">{r.fileName}</span>
                {r.document ? (
                  <Badge variant="info">
                    {r.document.docCode} · {r.document.version}
                  </Badge>
                ) : null}
                {r.error ? <span className="text-rose-600">{r.error}</span> : null}
              </div>
              {r.supersededDocumentId && r.document && !r.undone ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onUndoVersion(r.document.id, r.supersededDocumentId)}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Deshacer nueva versión</span>
                </Button>
              ) : r.undone ? (
                <Badge variant="warning">Versión anterior reactivada</Badge>
              ) : null}
            </div>
          ))}
          <Button variant="primary" size="sm" onClick={onReset}>
            Subir más documentos
          </Button>
        </div>
      ) : null}

      <Modal
        isOpen={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={inspectRow ? `Vista previa · ${inspectRow.fileName}` : 'Vista previa'}
        maxWidth="max-w-2xl"
      >
        {inspectRow ? (
          <div className="space-y-4 text-xs">
            <div>
              <p className="font-semibold mb-1">Texto extraído (inicio)</p>
              <pre className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3 whitespace-pre-wrap max-h-48 overflow-y-auto">
                {inspectRow.extractedTextPreview || 'Sin texto.'}
              </pre>
            </div>
            <div>
              <p className="font-semibold mb-1">
                Fragmentos detectados ({inspectRow.totalChunks || 0})
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(inspectRow.chunksPreview || []).map((c) => (
                  <div
                    key={c.position}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-2"
                  >
                    <p className="font-semibold text-itsi-700 dark:text-itsi-300">
                      #{c.position + 1} · {c.section}
                      {c.page ? ` (Pág. ${c.page})` : ''} · ~{c.tokens} tokens
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">{c.excerpt}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

QuickUploadFlow.propTypes = {
  step: PropTypes.number.isRequired,
  useAi: PropTypes.bool.isRequired,
  onUseAiChange: PropTypes.func.isRequired,
  rows: PropTypes.array.isRequired,
  results: PropTypes.array.isRequired,
  isAnalyzing: PropTypes.bool,
  isUploading: PropTypes.bool,
  progress: PropTypes.number,
  error: PropTypes.string,
  onFilesPicked: PropTypes.func.isRequired,
  onUpdateRow: PropTypes.func.isRequired,
  onApplyToAll: PropTypes.func.isRequired,
  onConfirmUpload: PropTypes.func.isRequired,
  onUndoVersion: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
};
