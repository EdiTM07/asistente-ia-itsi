import PropTypes from 'prop-types';

const BAR_TONES = {
  emerald: 'bg-emerald-600 dark:bg-emerald-500',
  amber: 'bg-amber-500 dark:bg-amber-400',
  rose: 'bg-rose-600 dark:bg-rose-500',
  blue: 'bg-blue-600 dark:bg-blue-500',
};

export function ProgressBreakdownCard({ title, subtitle = '', items }) {
  const total = items.reduce((acc, item) => acc + Number(item.count || 0), 0);

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-soft flex flex-col justify-between gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>

      <div className="space-y-3.5">
        {items.map((item) => {
          const count = Number(item.count || 0);
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {count} ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all ${BAR_TONES[item.tone] || BAR_TONES.blue}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

ProgressBreakdownCard.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      count: PropTypes.number.isRequired,
      tone: PropTypes.oneOf(['emerald', 'amber', 'rose', 'blue']),
    }),
  ).isRequired,
};
