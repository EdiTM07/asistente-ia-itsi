import PropTypes from 'prop-types';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';

export function RatingButtons({ rating, onRate }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={rating === 1}
        aria-label={ES.chat.helpful}
        onClick={() => onRate(1)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
          rating === 1
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{ES.chat.helpful}</span>
      </button>

      <button
        type="button"
        aria-pressed={rating === -1}
        aria-label={ES.chat.notHelpful}
        onClick={() => onRate(-1)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
          rating === -1
            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{ES.chat.notHelpful}</span>
      </button>

      {rating ? (
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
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
