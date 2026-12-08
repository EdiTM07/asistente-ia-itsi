import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function MiniBarChart({ series }) {
  if (!series || series.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {ES.admin.dashboard.noSeries}
      </p>
    );
  }

  const maxTotal = Math.max(1, ...series.map((d) => Number(d.total || 0)));

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex items-end gap-1.5 sm:gap-2 min-w-[280px] h-44 pt-4">
        {series.map((item) => {
          const total = Number(item.total || 0);
          const heightPct = Math.max(4, Math.round((total / maxTotal) * 100));
          const shortDate = String(item.date || '').slice(5);
          return (
            <div
              key={item.date}
              className="flex-1 flex flex-col items-center justify-end h-full gap-1"
            >
              <span className="text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                {total}
              </span>
              <div
                title={`${item.date}: ${total}`}
                style={{ height: `${heightPct}%` }}
                className="w-full max-w-[28px] rounded-t-md bg-itsi-600 dark:bg-itsi-500 transition-all"
              />
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                {shortDate}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

MiniBarChart.propTypes = {
  series: PropTypes.arrayOf(
    PropTypes.shape({
      date: PropTypes.string.isRequired,
      total: PropTypes.number,
    }),
  ).isRequired,
};
