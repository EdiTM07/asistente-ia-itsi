import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function SourceCard({ source, onSelect }) {
  const title = source.documentTitle || source.title || ES.chat.sourceModalTitle;
  const metaParts = [];
  if (source.section) {
    metaParts.push(`${ES.chat.sourceSection}: ${source.section}`);
  }
  if (source.validFrom) {
    metaParts.push(`${ES.chat.sourceValidFrom}: ${source.validFrom}`);
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(source)}
      className="w-full text-left rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 hover:border-itsi-400 hover:bg-itsi-50/60 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-itsi-500 transition-colors"
    >
      <p className="text-xs sm:text-sm font-medium text-itsi-800 dark:text-itsi-300 line-clamp-1">
        {title}
      </p>
      {metaParts.length > 0 ? (
        <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
          {metaParts.join(' · ')}
        </p>
      ) : null}
    </button>
  );
}

SourceCard.propTypes = {
  source: PropTypes.shape({
    chunkId: PropTypes.string,
    documentId: PropTypes.string,
    documentTitle: PropTypes.string,
    title: PropTypes.string,
    section: PropTypes.string,
    validFrom: PropTypes.string,
    excerpt: PropTypes.string,
  }).isRequired,
  onSelect: PropTypes.func.isRequired,
};
