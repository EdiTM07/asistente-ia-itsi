import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

const AREA_OPTIONS = [
  { value: '', label: ES.admin.tickets.filterAll },
  { value: 'Secretaría', label: 'Secretaría' },
  { value: 'Financiero', label: 'Financiero' },
  { value: 'Otro', label: 'Otro' },
];

export function ReportFiltersBar({
  from,
  to,
  area,
  compare,
  onChange,
  onPreset,
  onRefresh,
  isRefreshing = false,
}) {
  return (
    <div className="print:hidden rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap gap-1.5">
        {[
          ['today', ES.admin.reports.presetToday],
          ['7d', ES.admin.reports.preset7d],
          ['30d', ES.admin.reports.preset30d],
          ['month', ES.admin.reports.presetMonth],
          ['prevMonth', ES.admin.reports.presetPrevMonth],
        ].map(([id, label]) => (
          <Button key={id} size="sm" variant="secondary" onClick={() => onPreset(id)}>
            {label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <Input
          type="date"
          label={ES.admin.reports.fromLabel}
          value={from}
          onChange={(e) => onChange({ from: e.target.value })}
        />
        <Input
          type="date"
          label={ES.admin.reports.toLabel}
          value={to}
          onChange={(e) => onChange({ to: e.target.value })}
        />
        <Select
          label={ES.admin.reports.areaLabel}
          options={AREA_OPTIONS}
          value={area}
          onChange={(e) => onChange({ area: e.target.value })}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={compare}
              onChange={(e) => onChange({ compare: e.target.checked })}
            />
            <span>{ES.admin.reports.compareLabel}</span>
          </label>
          <Button size="sm" variant="ghost" disabled={isRefreshing} onClick={onRefresh}>
            {ES.admin.reports.refresh}
          </Button>
        </div>
      </div>
    </div>
  );
}

ReportFiltersBar.propTypes = {
  from: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
  area: PropTypes.string.isRequired,
  compare: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  onPreset: PropTypes.func.isRequired,
  onRefresh: PropTypes.func.isRequired,
  isRefreshing: PropTypes.bool,
};
