import PropTypes from 'prop-types';
import { ES } from '../../../i18n/es.js';
import { Modal } from '../Modal/index.js';
import { Button } from '../Button/index.js';

export function ConfirmDialog({
  isOpen,
  onCancel,
  onConfirm,
  title = ES.ui.confirmTitle,
  message = ES.ui.confirmMessage,
  confirmLabel = ES.common.confirm,
  cancelLabel = ES.common.cancel,
  danger = false,
  isLoading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    </Modal>
  );
}

ConfirmDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  title: PropTypes.string,
  message: PropTypes.string,
  confirmLabel: PropTypes.string,
  cancelLabel: PropTypes.string,
  danger: PropTypes.bool,
  isLoading: PropTypes.bool,
};
