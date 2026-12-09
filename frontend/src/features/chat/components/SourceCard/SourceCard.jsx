import PropTypes from 'prop-types';
import { BookOpen } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';

function formatDmy(iso) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso);
}

export function SourceCard({ source, onSelect }) {
  const title = source.documentTitle || source.title || ES.chat.sourceModalTitle;
  const dateLabel = source.validFrom
    ? `${ES.chat.sourceValidFrom}: ${source.validFrom}`
    : source.uploadedAt
      ? `Documento cargado el ${formatDmy(source.uploadedAt)}`
      : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(source)}
      className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 hover:border-itsi-400 hover:bg-itsi-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-itsi-500 transition-colors space-y-0.5"
    >
      <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
        <BookOpen
          className="h-4 w-4 shrink-0 text-itsi-700 dark:text-itsi-400"
          aria-hidden="true"
        />
        <span className="line-clamp-1">{title}</span>
      </div>
      {source.section ? (
        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">{source.section}</p>
      ) : null}
      {dateLabel ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{dateLabel}</p>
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
    uploadedAt: PropTypes.string,
    excerpt: PropTypes.string,
  }).isRequired,
  onSelect: PropTypes.func.isRequired,
};
