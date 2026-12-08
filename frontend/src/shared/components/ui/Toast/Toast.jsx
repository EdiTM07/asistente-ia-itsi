import PropTypes from 'prop-types';
import { X } from 'lucide-react';
import { ES } from '../../../i18n/es.js';

const TONES = {
  info: 'bg-itsi-900 text-white dark:bg-slate-800',
  success: 'bg-emerald-700 text-white dark:bg-emerald-600',
  warning: 'bg-amber-600 text-white',
  error: 'bg-red-700 text-white dark:bg-red-600',
};

export function Toast({ message, tone = 'info', onClose = null }) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${TONES[tone] || TONES.info}`}
    >
      <span className="break-words">{message}</span>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={ES.ui.toastClose}
          className="rounded-md p-1 hover:bg-white/15 shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

Toast.propTypes = {
  message: PropTypes.string,
  tone: PropTypes.oneOf(['info', 'success', 'warning', 'error']),
  onClose: PropTypes.func,
};
