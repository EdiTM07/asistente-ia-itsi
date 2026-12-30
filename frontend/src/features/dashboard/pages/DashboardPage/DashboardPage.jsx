import { ES } from '../../../../shared/i18n/es.js';
import { StatCard } from '../../../../shared/components/ui/StatCard/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';
import { useDashboardMetrics } from '../../hooks/useDashboardMetrics.js';
import { MiniBarChart } from '../../components/MiniBarChart/index.js';
import { ProgressBreakdownCard } from '../../components/ProgressBreakdownCard/index.js';

export function DashboardPage() {
  const { summary, series, isLoading } = useDashboardMetrics('14d');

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
    ratedCount30d: 0,
    confidenceDistribution: { alta: 0, media: 0, baja: 0 },
    openTickets: 0,
    inProgressTickets: 0,
    closedTickets: 0,
    activeDocuments: 0,
    totalChunks: 0,
  };

  const confidence = s.confidenceDistribution || { alta: 0, media: 0, baja: 0 };
  const activeTickets = (s.openTickets || 0) + (s.inProgressTickets || 0);
  const hasSeriesData = series.some((item) => Number(item.total || 0) > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Consultas totales"
          value={String(s.queries30d)}
          delta={`Hoy: ${s.queriesToday} · 7 días: ${s.queries7d} · 30 días: ${s.queries30d}`}
        />
        <StatCard
          label="Respuestas con fuente vs. derivadas"
          value={`${Math.round(s.answeredWithSourcesPct)}%  /  ${Math.round(s.escalatedPct)}%`}
          delta={`${s.answeredWithSourcesPct}% con citas oficiales · ${s.escalatedPct}% derivadas a ticket`}
        />
        <StatCard
          label="Tickets abiertos"
          value={String(activeTickets)}
          delta="Solicitudes pendientes o en proceso"
        />
        <StatCard
          label="Calificación útil"
          value={`${s.helpfulPct}%`}
          delta={`Basado en ${s.ratedCount30d || 0} valoraciones de usuarios`}
        />
        <StatCard
          label="Documentos vigentes"
          value={String(s.activeDocuments)}
          delta="Normativa activa en la base documental"
        />
        <StatCard
          label="Total de fragmentos"
          value={String(s.totalChunks)}
          delta="Vectores de 768 dimensiones indexados"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-soft flex flex-col">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Consultas por día
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Últimos 14 días</p>
          </div>
          <div className="flex-1 flex items-center justify-center pt-3">
            {hasSeriesData ? (
              <MiniBarChart series={series} />
            ) : (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Aún no hay consultas registradas.
              </p>
            )}
          </div>
        </section>

        <ProgressBreakdownCard
          title="Respuestas por nivel de confianza"
          subtitle="Distribución histórica del asistente"
          items={[
            { label: 'Confianza alta', count: confidence.alta || 0, tone: 'emerald' },
            { label: 'Confianza media', count: confidence.media || 0, tone: 'amber' },
            { label: 'Confianza baja', count: confidence.baja || 0, tone: 'rose' },
          ]}
        />

        <ProgressBreakdownCard
          title="Tickets por estado"
          subtitle="Seguimiento de atención humana"
          items={[
            { label: 'Abierto', count: s.openTickets || 0, tone: 'blue' },
            { label: 'En proceso', count: s.inProgressTickets || 0, tone: 'amber' },
            { label: 'Cerrado', count: s.closedTickets || 0, tone: 'emerald' },
          ]}
        />
      </div>
    </div>
  );
}
