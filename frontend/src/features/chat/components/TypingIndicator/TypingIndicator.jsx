import { ES } from '../../../../shared/i18n/es.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';

export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
    >
      <Spinner size="sm" />
      <span>{ES.chat.typing}</span>
    </div>
  );
}
