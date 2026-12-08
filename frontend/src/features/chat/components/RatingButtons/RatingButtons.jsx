import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function RatingButtons({ rating, onRate }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-pressed={rating === 1}
        aria-label={ES.chat.helpful}
        onClick={() => onRate(1)}
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors ${
          rating === 1
            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200'
            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <span aria-hidden="true">👍</span>
        <span>{ES.chat.helpful}</span>
      </button>

      <button
        type="button"
        aria-pressed={rating === -1}
        aria-label={ES.chat.notHelpful}
        onClick={() => onRate(-1)}
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors ${
          rating === -1
            ? 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200'
            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <span aria-hidden="true">👎</span>
        <span>{ES.chat.notHelpful}</span>
      </button>

      {rating ? (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {ES.chat.ratedThanks}
        </span>
      ) : null}
    </div>
  );
}

RatingButtons.propTypes = {
  rating: PropTypes.oneOf([1, -1, null]),
  onRate: PropTypes.func.isRequired,
};
