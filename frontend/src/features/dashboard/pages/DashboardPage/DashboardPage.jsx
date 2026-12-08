import { useState } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { StatCard } from '../../../../shared/components/ui/StatCard/index.js';
import { ChartCard } from '../../../../shared/components/ui/ChartCard/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { useDashboardMetrics } from '../../hooks/useDashboardMetrics.js';
import { MiniBarChart } from '../../components/MiniBarChart/index.js';

export function DashboardPage() {
  const [range, setRange] = useState('7d');
  const { summary, series, isLoading } = useDashboardMetrics(range);

  if (isLoading && !summary) {
    return (
      <div className="py-12 flex justify-center">
        <Spinner size="lg" label={ES.common.loading} />
      </div>
    );
  }

  const s = summary || {
    queriesToday: 0,
    queries7d: 0,
    queries30d: 0,
    answeredWithSourcesPct: 0,
    escalatedPct: 0,
    helpfulPct: 0,
    openTickets: 0,
    activeDocuments: 0,
    totalChunks: 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.admin.dashboard.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.dashboard.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={ES.admin.dashboard.queriesToday} value={String(s.queriesToday)} />
        <StatCard label={ES.admin.dashboard.queries7d} value={String(s.queries7d)} />
        <StatCard label={ES.admin.dashboard.queries30d} value={String(s.queries30d)} />
        <StatCard label={ES.admin.dashboard.openTickets} value={String(s.openTickets)} />
        <StatCard label={ES.admin.dashboard.answeredPct} value={`${s.answeredWithSourcesPct} %`} />
        <StatCard label={ES.admin.dashboard.escalatedPct} value={`${s.escalatedPct} %`} />
        <StatCard label={ES.admin.dashboard.helpfulPct} value={`${s.helpfulPct} %`} />
        <StatCard
          label={ES.admin.dashboard.activeDocs}
          value={String(s.activeDocuments)}
          delta={`${s.totalChunks} ${ES.admin.dashboard.totalChunks.toLowerCase()}`}
        />
      </div>

      <ChartCard
        title={ES.admin.dashboard.chartTitle}
        actions={
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant={range === '7d' ? 'primary' : 'secondary'}
              onClick={() => setRange('7d')}
            >
              {ES.admin.dashboard.range7d}
            </Button>
            <Button
              size="sm"
              variant={range === '30d' ? 'primary' : 'secondary'}
              onClick={() => setRange('30d')}
            >
              {ES.admin.dashboard.range30d}
            </Button>
          </div>
        }
      >
        <MiniBarChart series={series} />
      </ChartCard>
    </div>
  );
}
