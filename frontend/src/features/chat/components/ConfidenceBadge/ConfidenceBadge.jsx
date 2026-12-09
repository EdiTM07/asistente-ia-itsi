import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

const CONFIDENCE_MAP = {
  alta: {
    label: ES.chat.confidenceAlta,
    classes:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  media: {
    label: ES.chat.confidenceMedia,
    classes:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  baja: {
    label: ES.chat.confidenceBaja,
    classes:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export function ConfidenceBadge({ level }) {
  const entry = CONFIDENCE_MAP[level] || CONFIDENCE_MAP.baja;
  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium ${entry.classes}`}
    >
      {entry.label}
    </span>
  );
}

ConfidenceBadge.propTypes = {
  level: PropTypes.oneOf(['alta', 'media', 'baja']),
};
