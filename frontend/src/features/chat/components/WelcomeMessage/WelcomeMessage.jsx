import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function WelcomeMessage({ message }) {
  return (
    <div className="rounded-2xl border border-itsi-200 bg-itsi-50/70 p-4 sm:p-5 dark:border-itsi-900 dark:bg-itsi-950/40">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-itsi-700 text-xs font-bold text-white dark:bg-itsi-500 dark:text-slate-950"
        >
          ITSI
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {ES.chat.assistantLabel}
          </h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
            {message}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ES.chat.emptyConversationHint}
          </p>
        </div>
      </div>
    </div>
  );
}

WelcomeMessage.propTypes = {
  message: PropTypes.string.isRequired,
};
