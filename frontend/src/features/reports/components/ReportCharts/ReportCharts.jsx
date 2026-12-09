import PropTypes from 'prop-types';
import { Card } from '../../../../shared/components/ui/Card/index.js';

const CONF_COLORS = {
  alta: { label: 'Alta', bar: 'bg-emerald-500' },
  media: { label: 'Media', bar: 'bg-amber-500' },
  baja: { label: 'Baja', bar: 'bg-rose-500' },
};

export function ReportCharts({ daily = [], confidenceDistribution = [] }) {
  const maxDay = Math.max(1, ...daily.map((d) => Number(d.total || 0)));

  const confMap = new Map(
    confidenceDistribution.map((c) => [String(c.confidence || 'baja'), Number(c.count || 0)]),
  );
  const confBars = ['alta', 'media', 'baja'].map((key) => ({
    key,
    label: CONF_COLORS[key].label,
    barClass: CONF_COLORS[key].bar,
    count: confMap.get(key) || 0,
  }));
  const maxConf = Math.max(1, ...confBars.map((b) => b.count));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2">
        <Card title="Consultas por día">
          {daily.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Sin consultas registradas en el periodo seleccionado.
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <div className="flex items-end gap-1.5 min-w-[280px] h-48 pt-4 pb-1">
                {daily.map((d) => {
                  const total = Number(d.total || 0);
                  const hPct = Math.max(5, Math.round((total / maxDay) * 100));
                  return (
                    <div
                      key={d.day}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                    >
                      <span className="text-[10px] tabular-nums text-slate-500">{total}</span>
                      <div
                        title={`${d.day}: ${total} consultas`}
                        style={{ height: `${hPct}%` }}
                        className="w-full max-w-[26px] rounded-t-md bg-itsi-700 dark:bg-itsi-400"
                      />
                      <span className="text-[10px] text-slate-500 truncate max-w-full">
                        {String(d.day || '').slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card title="Distribución por nivel de confianza">
        <div className="flex items-end justify-around h-48 pt-4 pb-1 gap-4">
          {confBars.map((b) => {
            const hPct = b.count > 0 ? Math.max(8, Math.round((b.count / maxConf) * 100)) : 2;
            return (
              <div
                key={b.key}
                className="flex flex-col items-center justify-end h-full flex-1 gap-1"
              >
                <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  {b.count}
                </span>
                <div
                  style={{ height: `${hPct}%` }}
                  className={`w-12 max-w-full rounded-t-lg ${b.barClass}`}
                />
                <span className="text-xs text-slate-600 dark:text-slate-300">{b.label}</span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

ReportCharts.propTypes = {
  daily: PropTypes.arrayOf(PropTypes.object),
  confidenceDistribution: PropTypes.arrayOf(PropTypes.object),
};
