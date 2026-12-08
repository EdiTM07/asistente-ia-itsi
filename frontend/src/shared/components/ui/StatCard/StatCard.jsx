import PropTypes from 'prop-types';

export function StatCard({ label, value, delta = '', icon = null }) {
  return (
    <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-soft flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
        {delta ? <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{delta}</p> : null}
      </div>
      {icon ? (
        <div className="rounded-lg bg-itsi-50 dark:bg-itsi-900/40 p-2 text-itsi-700 dark:text-itsi-300 shrink-0">
          {icon}
        </div>
      ) : null}
    </article>
  );
}

StatCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  delta: PropTypes.string,
  icon: PropTypes.node,
};
