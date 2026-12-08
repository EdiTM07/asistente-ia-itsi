import PropTypes from 'prop-types';
import { ES } from '../../../i18n/es.js';

export function ProgressBar({ value = 0, label = ES.ui.progressLabel }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

  return (
    <div className="w-full space-y-1">
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
        <span>{label}</span>
        <span className="font-medium">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-itsi-700 dark:bg-itsi-400 transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

ProgressBar.propTypes = {
  value: PropTypes.number,
  label: PropTypes.string,
};
