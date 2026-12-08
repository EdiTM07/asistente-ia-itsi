import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';

export function DocumentChunksModal({ isOpen, onClose, chunks, isLoading = false }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={ES.admin.documents.chunksTitle}
      maxWidth="max-w-2xl"
    >
      {isLoading ? (
        <div className="py-8 flex justify-center">
          <Spinner size="md" label={ES.common.loading} />
        </div>
      ) : chunks.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{ES.admin.documents.noChunks}</p>
      ) : (
        <div className="space-y-3">
          {chunks.map((c, idx) => (
            <div
              key={c.id || idx}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-800/60"
            >
              <p className="font-semibold text-itsi-700 dark:text-itsi-300">
                #{c.chunkIndex ?? idx + 1} · {c.section || 'General'}
              </p>
              <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

DocumentChunksModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  chunks: PropTypes.arrayOf(PropTypes.object).isRequired,
  isLoading: PropTypes.bool,
};
