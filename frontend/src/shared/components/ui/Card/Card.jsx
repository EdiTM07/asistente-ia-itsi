import PropTypes from 'prop-types';

export function Card({ children, title = '', subtitle = '', actions = null, className = '' }) {
  return (
    <section
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft ${className}`}
    >
      {title || subtitle || actions ? (
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
          ) : null}
        </header>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

Card.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  actions: PropTypes.node,
  className: PropTypes.string,
};
