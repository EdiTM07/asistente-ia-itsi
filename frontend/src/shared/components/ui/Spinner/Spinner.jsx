import PropTypes from 'prop-types';
import { ES } from '../../../i18n/es.js';

const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[3px]',
};

export function Spinner({ size = 'md', label = ES.common.loading, className = '' }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className={`animate-spin rounded-full border-slate-300 border-t-itsi-700 dark:border-slate-700 dark:border-t-itsi-400 ${SIZES[size] || SIZES.md}`}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

Spinner.propTypes = {
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  label: PropTypes.string,
  className: PropTypes.string,
};
