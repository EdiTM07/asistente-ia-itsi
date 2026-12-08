import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function DemoNotice({ visible }) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs sm:text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
    >
      {ES.chat.demoNotice}
    </div>
  );
}

DemoNotice.propTypes = {
  visible: PropTypes.bool,
};
