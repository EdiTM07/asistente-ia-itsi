import PropTypes from 'prop-types';
import { Calendar, Download, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

const AREA_OPTIONS = [
  { value: '', label: 'Todas' },
  { value: 'Secretaría', label: 'Secretaría' },
  { value: 'Financiero', label: 'Financiero' },
  { value: 'Otro', label: 'Otro' },
];

const PRESETS = [
  ['today', ES.admin.reports.presetToday],
  ['7d', 'Últimos 7 días'],
  ['30d', 'Últimos 30 días'],
  ['month', ES.admin.reports.presetMonth],
  ['prevMonth', ES.admin.reports.presetPrevMonth],
];

export function ReportFiltersBar({
  activePreset = '30d',
  from,
  to,
  area,
  compare,
  updatedAt,
  onChange,
  onPreset,
  onRefresh,
  onExportExcel,
  onExportCsv,
  onOpenPrintable,
  isRefreshing = false,
}) {
  const updatedTime = updatedAt
    ? new Intl.DateTimeFormat('es-EC', { timeStyle: 'medium' }).format(new Date(updatedAt))
    : '—';

  return (
    <div className="print:hidden rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Periodo:</span>
        </span>
        {PRESETS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onPreset(id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activePreset === id
                ? 'bg-itsi-900 text-white dark:bg-itsi-500 dark:text-slate-950'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onExportExcel}>
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Exportar reporte completo (Excel)</span>
        </Button>
        <Button size="sm" variant="primary" onClick={onOpenPrintable}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Generar informe imprimible</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={onExportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{ES.admin.reports.exportCsv}</span>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs sm:text-sm">
        <label className="flex items-center gap-1.5">
          <span className="text-slate-500">{ES.admin.reports.fromLabel}</span>
          <input
            type="date"
            value={from}
            onChange={(e) => onChange({ from: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </label>

        <label className="flex items-center gap-1.5">
          <span className="text-slate-500">{ES.admin.reports.toLabel}</span>
          <input
            type="date"
            value={to}
            onChange={(e) => onChange({ to: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </label>

        <label className="flex items-center gap-1.5">
          <span className="text-slate-500">{ES.admin.reports.areaLabel}</span>
          <select
            value={area}
            onChange={(e) => onChange({ area: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            {AREA_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={compare}
            onChange={(e) => onChange({ compare: e.target.checked })}
          />
          <span className="text-xs text-slate-700 dark:text-slate-200">
            {ES.admin.reports.compareLabel}
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>Actualizado: {updatedTime} (EC)</span>
        <Button size="sm" variant="secondary" disabled={isRefreshing} onClick={onRefresh}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{ES.admin.reports.refresh}</span>
        </Button>
      </div>
    </div>
  );
}

ReportFiltersBar.propTypes = {
  activePreset: PropTypes.string,
  from: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
  area: PropTypes.string.isRequired,
  compare: PropTypes.bool.isRequired,
  updatedAt: PropTypes.number,
  onChange: PropTypes.func.isRequired,
  onPreset: PropTypes.func.isRequired,
  onRefresh: PropTypes.func.isRequired,
  onExportExcel: PropTypes.func.isRequired,
  onExportCsv: PropTypes.func.isRequired,
  onOpenPrintable: PropTypes.func.isRequired,
  isRefreshing: PropTypes.bool,
};
