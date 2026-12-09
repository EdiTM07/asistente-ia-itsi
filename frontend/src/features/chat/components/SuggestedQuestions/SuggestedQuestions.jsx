import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function SuggestedQuestions({ questions, disabled = false, onSelect }) {
  if (!questions || questions.length === 0) {
    return null;
  }

  return (
    <section aria-label={ES.chat.suggestedTitle} className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {ES.chat.suggestedTitle}
      </h3>
      <div className="flex flex-wrap gap-2">
        {questions.map((item) => {
          const text = typeof item === 'string' ? item : item.text || item.question;
          const key = typeof item === 'string' ? item : item.id || text;
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(text)}
              className="text-left rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs sm:text-sm text-slate-700 shadow-sm hover:border-itsi-400 hover:bg-itsi-50 hover:text-itsi-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-itsi-500 dark:hover:bg-slate-800 transition-colors"
            >
              {text}
            </button>
          );
        })}
      </div>
    </section>
  );
}

SuggestedQuestions.propTypes = {
  questions: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        id: PropTypes.string,
        text: PropTypes.string,
        question: PropTypes.string,
      }),
    ]),
  ).isRequired,
  disabled: PropTypes.bool,
  onSelect: PropTypes.func.isRequired,
};
