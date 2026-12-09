import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

function formatDmy(iso) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso);
}

export function SourcePanel({ source, onClose }) {
  const isOpen = Boolean(source);
  const title = source?.documentTitle || source?.title || ES.chat.sourceModalTitle;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {ES.common.close}
        </Button>
      }
    >
      {source ? (
        <div className="space-y-3 text-sm">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
            {source.section ? (
              <div>
                <dt className="font-semibold text-slate-800 dark:text-slate-100">
                  {ES.chat.sourceSection}
                </dt>
                <dd>{source.section}</dd>
              </div>
            ) : null}
            {source.validFrom ? (
              <div>
                <dt className="font-semibold text-slate-800 dark:text-slate-100">
                  {ES.chat.sourceValidFrom}
                </dt>
                <dd>{source.validFrom}</dd>
              </div>
            ) : source.uploadedAt ? (
              <div>
                <dt className="font-semibold text-slate-800 dark:text-slate-100">Fecha</dt>
                <dd>Documento cargado el {formatDmy(source.uploadedAt)}</dd>
              </div>
            ) : null}
          </dl>

          {source.excerpt ? (
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {ES.chat.sourceExcerptLabel}
              </p>
              <blockquote className="rounded-xl border-l-4 border-itsi-500 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 whitespace-pre-line dark:bg-slate-800/80 dark:text-slate-100">
                {source.excerpt}
              </blockquote>
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}

SourcePanel.propTypes = {
  source: PropTypes.shape({
    documentTitle: PropTypes.string,
    title: PropTypes.string,
    section: PropTypes.string,
    validFrom: PropTypes.string,
    uploadedAt: PropTypes.string,
    excerpt: PropTypes.string,
  }),
  onClose: PropTypes.func.isRequired,
};
