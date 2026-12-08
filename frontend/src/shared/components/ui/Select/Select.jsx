import { useId } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../i18n/es.js';

export function Select({
  id,
  label = '',
  options = [],
  placeholder = '',
  error = '',
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const errorId = `${fieldId}-error`;

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {label}
        </label>
      ) : null}
      <select
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full min-h-[40px] rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors ${
          error
            ? 'border-red-500 focus:border-red-500'
            : 'border-slate-300 dark:border-slate-700 focus:border-itsi-500'
        } disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
        {...rest}
      >
        {placeholder ? <option value="">{placeholder || ES.ui.selectPlaceholder}</option> : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

Select.propTypes = {
  id: PropTypes.string,
  label: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ),
  placeholder: PropTypes.string,
  error: PropTypes.string,
  className: PropTypes.string,
};
