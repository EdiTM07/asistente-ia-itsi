import PropTypes from 'prop-types';
import { ArrowLeft, Download, Printer, Sparkles } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Textarea } from '../../../../shared/components/ui/Textarea/index.js';
import { ReportCharts } from '../ReportCharts/index.js';

function formatSeconds(ms) {
  const n = Number(ms || 0);
  if (!n) return '0.00 s';
  return `${(n / 1000).toFixed(2)} s`;
}

export function PrintableReportPreview({
  data,
  from,
  to,
  area,
  aiEnabled,
  aiDraft,
  aiDraftLabel,
  isGeneratingAi = false,
  onToggleAi,
  onAiDraftChange,
  onBack,
}) {
  const k = data?.kpis || {};
  const institution = data?.institutionName || 'ITSI — INSTITUTO TECNOLÓGICO SUPERIOR';
  const emittedAt = new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  const kpiBoxes = [
    { label: 'Total de consultas', value: k.totalQueries ?? 0 },
    { label: 'Respondidas con fuente', value: k.answeredWithSources ?? 0 },
    { label: 'Derivadas a ticket', value: k.escalatedQueries ?? 0 },
    { label: 'Tickets creados', value: k.ticketsCreated ?? 0 },
    { label: 'Resolución automática', value: `${k.autoResolutionPct ?? 0} %` },
    { label: 'Calificadas "Útil"', value: `${k.helpfulPct ?? 0} %` },
    { label: 'Tiempo promedio', value: formatSeconds(k.avgLatencyMs) },
    { label: 'Respuestas calificadas', value: k.ratedCount ?? 0 },
  ];

  return (
    <div className="space-y-5">
      <div className="print:hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="secondary" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a pestañas</span>
            </Button>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Vista previa de informe imprimible (A4)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Descarga el PDF directamente o imprime desde el navegador en formato A4 limpio.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={isGeneratingAi}
            onClick={onToggleAi}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Sparkles className="h-4 w-4 text-itsi-600" aria-hidden="true" />
            <span>
              {isGeneratingAi
                ? 'Redactando resumen con IA...'
                : aiEnabled
                  ? 'Ocultar resumen con IA'
                  : 'Redactar resumen con IA'}
            </span>
          </button>

          <Button size="sm" variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Imprimir</span>
          </Button>
          <Button size="sm" variant="primary" onClick={() => window.print()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Descargar PDF</span>
          </Button>
        </div>
      </div>

      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 print:border-0 print:shadow-none print:p-0 space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-itsi-900 dark:border-itsi-400">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {institution}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Informe Administrativo — {ES.app.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Periodo analizado: <strong>{from}</strong> al <strong>{to}</strong> · Área:{' '}
              <strong>{area || 'Todas'}</strong> · Zona horaria: America/Guayaquil
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Fecha de emisión</p>
            <p>{emittedAt}</p>
          </div>
        </header>

        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-itsi-900 dark:text-itsi-300">
            1. Indicadores clave del periodo
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {kpiBoxes.map((b) => (
              <div
                key={b.label}
                className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.label}</p>
                <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  {b.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-itsi-900 dark:text-itsi-300">
            2. Evolución diaria y nivel de confianza
          </h3>
          <ReportCharts
            daily={data?.daily || []}
            confidenceDistribution={data?.confidenceDistribution || []}
          />
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-itsi-900 dark:text-itsi-300">
            3. Hallazgos clave
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
            {(data?.findings || []).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>

        {aiEnabled && aiDraft ? (
          <section className="space-y-2 rounded-xl border border-itsi-200 bg-itsi-50/40 p-4 dark:border-itsi-900 dark:bg-itsi-950/30">
            <Badge variant="info">
              {aiDraftLabel || 'Redactado con IA a partir de los datos agregados'}
            </Badge>
            <div className="print:hidden">
              <Textarea
                rows={4}
                value={aiDraft}
                onChange={(e) => onAiDraftChange(e.target.value)}
              />
            </div>
            <p className="hidden print:block text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {aiDraft}
            </p>
          </section>
        ) : null}

        <footer className="pt-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap justify-between gap-2">
          <span>{ES.admin.reports.printFooter}</span>
          <span>{ES.app.name}</span>
        </footer>
      </article>
    </div>
  );
}

PrintableReportPreview.propTypes = {
  data: PropTypes.object,
  from: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
  area: PropTypes.string.isRequired,
  aiEnabled: PropTypes.bool.isRequired,
  aiDraft: PropTypes.string,
  aiDraftLabel: PropTypes.string,
  isGeneratingAi: PropTypes.bool,
  onToggleAi: PropTypes.func.isRequired,
  onAiDraftChange: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
};
