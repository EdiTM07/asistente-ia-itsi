import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { StatCard } from '../../../../shared/components/ui/StatCard/index.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Textarea } from '../../../../shared/components/ui/Textarea/index.js';
import { ReportCharts } from '../ReportCharts/index.js';

function formatSeconds(ms) {
  const n = Number(ms || 0);
  return n ? `${(n / 1000).toFixed(2)} s` : '0.00 s';
}

function formatDelta(d) {
  if (!d) return '';
  const arrow = d.direction === 'up' ? '↑' : d.direction === 'down' ? '↓' : '→';
  return `${arrow} ${d.pct > 0 ? '+' : ''}${d.pct} % vs periodo anterior`;
}

export function ReportTabView({
  tab,
  data,
  aiDraft,
  aiDraftLabel,
  onAiDraftChange,
  onGenerateAiSummary,
  isGeneratingAi = false,
}) {
  if (!data) return null;

  if (tab === 'executive') {
    const k = data.kpis || {};
    const c = data.comparison || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Total de consultas</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {k.totalQueries ?? 0}
            </p>
            {c.totalQueries ? (
              <p className="mt-0.5 text-[11px] text-slate-500">{formatDelta(c.totalQueries)}</p>
            ) : null}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Respondidas con fuente</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {k.answeredWithSources ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Derivadas a ticket</p>
            <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
              {k.escalatedQueries ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Tickets creados</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {k.ticketsCreated ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Resolución automática</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {k.autoResolutionPct ?? 0} %
            </p>
            <p className="text-[11px] text-slate-400">Con fuente / total</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Calificadas &quot;Útil&quot;</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {k.helpfulPct ?? 0} %
            </p>
            <p className="text-[11px] text-slate-400">{k.ratedCount ?? 0} calificaciones</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 truncate">Tiempo promedio</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {formatSeconds(k.avgLatencyMs)}
            </p>
          </div>
        </div>

        <ReportCharts
          daily={data.daily || []}
          confidenceDistribution={data.confidenceDistribution || []}
        />

        <Card title={ES.admin.reports.findingsTitle}>
          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-200">
            {(data.findings || []).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Card>

        <Card
          title={ES.admin.reports.aiSummaryButton}
          subtitle={ES.admin.reports.aiSummaryHint}
          actions={
            <Button
              size="sm"
              variant="secondary"
              disabled={isGeneratingAi}
              onClick={onGenerateAiSummary}
            >
              {ES.admin.reports.aiSummaryButton}
            </Button>
          }
        >
          {aiDraft ? (
            <div className="space-y-2">
              <Badge variant="info">{aiDraftLabel}</Badge>
              <Textarea
                rows={4}
                value={aiDraft}
                onChange={(e) => onAiDraftChange(e.target.value)}
              />
            </div>
          ) : null}
        </Card>
      </div>
    );
  }

  if (tab === 'usage') {
    const s = data.summary || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Total" value={s.total ?? 0} />
          <StatCard
            label="Sesiones únicas"
            value={s.uniqueSessions ?? 0}
            delta={`${s.avgMessagesPerSession ?? 0} msg/sesión`}
          />
          <StatCard
            label="Latencia p50 / p90"
            value={`${s.p50Ms ?? 0} ms`}
            delta={`p90: ${s.p90Ms ?? 0} ms`}
          />
          <StatCard
            label="Sin info / Fuera ámbito"
            value={`${s.noInfo ?? 0} / ${s.outOfScope ?? 0}`}
          />
        </div>
        <Card>
          <Table
            columns={[
              { key: 'q', header: 'Pregunta (enmascarada)', render: (r) => r.question },
              {
                key: 'conf',
                header: 'Confianza',
                render: (r) => <Badge variant="info">{r.confidence}</Badge>,
              },
              { key: 'src', header: 'Fuentes', render: (r) => r.sourcesCount },
              { key: 'ms', header: 'Tiempo (ms)', render: (r) => r.responseMs ?? '—' },
            ]}
            rows={data.rows || []}
            getRowKey={(r) => r.id}
          />
        </Card>
      </div>
    );
  }

  if (tab === 'topics') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Top 10 temas (documento principal)">
          <Table
            columns={[
              { key: 't', header: 'Tema', render: (r) => r.topic },
              { key: 'c', header: 'Consultas', render: (r) => r.count },
            ]}
            rows={data.topTopics || []}
            getRowKey={(r) => r.topic}
          />
        </Card>
        <Card title="Top 15 preguntas frecuentes y palabras clave">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {(data.topKeywords || []).map((k) => (
              <Badge key={k.keyword} variant="neutral">
                {k.keyword} ({k.count})
              </Badge>
            ))}
          </div>
          <Table
            columns={[
              { key: 'q', header: 'Pregunta', render: (r) => r.question },
              { key: 'c', header: 'Veces', render: (r) => r.count },
            ]}
            rows={data.topQuestions || []}
            getRowKey={(r) => r.question}
          />
        </Card>
      </div>
    );
  }

  if (tab === 'gaps') {
    return (
      <div className="space-y-4">
        <Card title="Brechas de cobertura">
          <Table
            columns={[
              { key: 'q', header: 'Pregunta (enmascarada)', render: (r) => r.question },
              { key: 'c', header: 'Veces', render: (r) => r.count },
              { key: 'h', header: 'Atendida', render: (r) => (r.handled ? 'Sí' : 'No') },
            ]}
            rows={data.gaps || []}
            getRowKey={(r) => r.latestMessageId || r.question}
          />
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="Documentos vigentes nunca citados">
            <Table
              columns={[
                { key: 'code', header: 'Código', render: (r) => r.doc_code || '—' },
                { key: 'title', header: 'Título', render: (r) => r.title },
              ]}
              rows={data.neverCitedDocs || []}
              getRowKey={(r) => r.id}
            />
          </Card>
          <Card title="Documentos más citados">
            <Table
              columns={[
                { key: 'title', header: 'Título', render: (r) => r.title },
                { key: 'c', header: 'Citas', render: (r) => r.citations },
              ]}
              rows={data.mostCitedDocs || []}
              getRowKey={(r) => r.id}
            />
          </Card>
        </div>
      </div>
    );
  }

  if (tab === 'tickets') {
    const s = data.summary || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Total tickets" value={s.total ?? 0} />
          <StatCard
            label="Abiertos / Proceso / Cerrados"
            value={`${s.open ?? 0}/${s.inProgress ?? 0}/${s.closed ?? 0}`}
          />
          <StatCard
            label="Resolución media"
            value={`${s.avgResolutionHours ?? 0} h`}
            delta={`>3 días: ${s.openOver3Days ?? 0}`}
          />
          <StatCard
            label="Notificados OK / Fallo"
            value={`${s.notifiedOk ?? 0} / ${s.notifiedFailed ?? 0}`}
          />
        </div>
        <Card>
          <Table
            columns={[
              { key: 'code', header: 'Código', render: (r) => r.ticket_code },
              { key: 'area', header: 'Área', render: (r) => r.suggested_area },
              { key: 'st', header: 'Estado', render: (r) => r.status },
              { key: 'n', header: 'Notificado', render: (r) => (r.notified ? 'Sí' : 'No') },
            ]}
            rows={data.rows || []}
            getRowKey={(r) => r.ticket_code}
          />
        </Card>
      </div>
    );
  }

  if (tab === 'satisfaction') {
    const s = data.summary || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard
            label="Útil"
            value={`${s.helpfulPct ?? 0} %`}
            delta={`${s.helpful ?? 0} votos`}
          />
          <StatCard
            label="No útil"
            value={`${s.notHelpfulPct ?? 0} %`}
            delta={`${s.notHelpful ?? 0} votos`}
          />
          <StatCard label="Tasa de calificación" value={`${s.ratingRatePct ?? 0} %`} />
        </div>
        <Card title="Respuestas calificadas como no útiles">
          <Table
            columns={[
              { key: 'q', header: 'Pregunta', render: (r) => r.question },
              { key: 'conf', header: 'Confianza', render: (r) => r.confidence },
            ]}
            rows={data.negativeRows || []}
            getRowKey={(r) => r.id}
          />
        </Card>
      </div>
    );
  }

  if (tab === 'documents') {
    const s = data.summary || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="Vigentes"
            value={s.active_docs ?? 0}
            delta={`Fragmentos: ${s.total_chunks ?? 0}`}
          />
          <StatCard
            label="Derogados / Borradores"
            value={`${s.repealed_docs ?? 0} / ${s.draft_docs ?? 0}`}
          />
          <StatCard
            label="Por vencer (30d)"
            value={s.expiring_30d ?? 0}
            delta={`Vencidos: ${s.expired_still_active ?? 0}`}
          />
          <StatCard label="Sin fragmentos" value={s.without_chunks ?? 0} />
        </div>
        <Card>
          <Table
            columns={[
              { key: 'title', header: 'Documento', render: (r) => r.title },
              { key: 'st', header: 'Estado', render: (r) => r.status },
              { key: 'ch', header: 'Fragmentos', render: (r) => r.chunk_count },
              { key: 'cit', header: 'Citas', render: (r) => r.citations },
            ]}
            rows={data.documents || []}
            getRowKey={(r) => r.id}
          />
        </Card>
      </div>
    );
  }

  const s = data.summary || {};
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Llamadas al modelo" value={s.llm_calls ?? 0} />
        <StatCard label="Resueltas sin LLM" value={s.resolved_without_llm ?? 0} />
        <StatCard
          label="Respaldos / Errores"
          value={`${s.fallback_uses ?? 0} / ${s.upstream_errors ?? 0}`}
        />
        <StatCard
          label="Tokens (in / out)"
          value={`${s.total_tokens_in ?? 0}`}
          delta={`out: ${s.total_tokens_out ?? 0}`}
        />
      </div>
      <Card title="Histograma de similitud máxima">
        <Table
          columns={[
            { key: 'b', header: 'Rango de similitud', render: (r) => r.bucket },
            { key: 'c', header: 'Consultas', render: (r) => r.count },
          ]}
          rows={data.similarityHistogram || []}
          getRowKey={(r) => r.bucket}
        />
      </Card>
    </div>
  );
}

ReportTabView.propTypes = {
  tab: PropTypes.string.isRequired,
  data: PropTypes.object,
  aiDraft: PropTypes.string,
  aiDraftLabel: PropTypes.string,
  onAiDraftChange: PropTypes.func.isRequired,
  onGenerateAiSummary: PropTypes.func.isRequired,
  isGeneratingAi: PropTypes.bool,
};
