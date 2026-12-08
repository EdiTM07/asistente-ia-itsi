import PropTypes from 'prop-types';
import { ES } from '../../../i18n/es.js';

export function EmptyState({
  title = ES.common.empty,
  description = '',
  icon = null,
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-6 py-10">
      {icon ? <div className="mb-3 text-slate-400 dark:text-slate-500">{icon}</div> : null}
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

EmptyState.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  icon: PropTypes.node,
  action: PropTypes.node,
};
