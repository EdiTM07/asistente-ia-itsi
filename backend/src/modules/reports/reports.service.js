import { maskPii } from '../../shared/text/mask-pii.js';
import {
  computeDelta,
  computePreviousPeriod,
  extractTopKeywords,
  generateRuleFindings,
  normalizeQuestion,
  resolveDateRange,
  toUtf8BomCsv,
} from './reports.utils.js';
import { buildXlsxWorkbook } from './xlsx-builder.js';

function pct(part, total) {
  if (!total || total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/**
 * Business service for the 8 report tabs, period comparisons, CSV/Excel exports,
 * optional aggregated-only AI summary, and demo data lifecycle.
 * @param {{
 *   reportsRepository: ReturnType<import('./reports.repository.js').createReportsRepository>,
 *   settingsService: { getSettings: () => Promise<Record<string, unknown>> },
 *   llmProvider?: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   auditService: { record: (entry: object) => Promise<void> }
 * }} deps
 */
export function createReportsService({
  reportsRepository,
  settingsService,
  llmProvider,
  auditService,
}) {
  async function buildExecutive({ from, to, area, compare }) {
    const [raw, hasDemo, settings] = await Promise.all([
      reportsRepository.getExecutiveSummary({ from, to, area }),
      reportsRepository.hasDemoData(),
      settingsService.getSettings(),
    ]);

    const t = raw.totals;
    const totalQueries = Number(t.total_queries || 0);
    const answeredWithSources = Number(t.answered_with_sources || 0);
    const escalatedQueries = Number(t.escalated_queries || 0);
    const helpfulCount = Number(t.helpful_count || 0);
    const ratedCount = Number(t.rated_count || 0);
    const ticketsCreated = Number(raw.tickets?.tickets_created || 0);
    const openTicketsOver3Days = Number(raw.tickets?.open_over_3d || 0);

    const kpis = {
      totalQueries,
      answeredWithSources,
      escalatedQueries,
      ticketsCreated,
      autoResolutionPct: pct(answeredWithSources, totalQueries),
      helpfulPct: pct(helpfulCount, ratedCount),
      ratedCount,
      avgLatencyMs: Math.round(Number(t.avg_latency_ms || 0)),
      openTicketsOver3Days,
    };

    let comparison = null;
    if (compare) {
      const prevRange = computePreviousPeriod(from, to);
      const prevRaw = await reportsRepository.getExecutiveSummary({
        from: prevRange.from,
        to: prevRange.to,
        area,
      });
      const pt = prevRaw.totals;
      const prevTotal = Number(pt.total_queries || 0);
      const prevAnswered = Number(pt.answered_with_sources || 0);
      comparison = {
        period: prevRange,
        totalQueries: computeDelta(totalQueries, prevTotal),
        autoResolutionPct: computeDelta(kpis.autoResolutionPct, pct(prevAnswered, prevTotal)),
        ticketsCreated: computeDelta(ticketsCreated, Number(prevRaw.tickets?.tickets_created || 0)),
      };
    }

    return {
      period: { from, to },
      hasDemoData: hasDemo,
      institutionName: String(settings?.institution_name || 'ITSI'),
      kpis,
      comparison,
      daily: raw.daily,
      confidenceDistribution: raw.confidence,
      findings: generateRuleFindings(kpis),
    };
  }

  return {
    async getExecutive(query) {
      const range = resolveDateRange(query);
      return buildExecutive({ ...range, area: query.area, compare: query.compare });
    },

    async getUsage(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getUsageBreakdown({
          ...range,
          area: query.area,
          page: query.page || 1,
          pageSize: query.pageSize || 20,
        }),
        reportsRepository.hasDemoData(),
      ]);

      const total = Number(raw.stats?.total || 0);
      const sessions = Number(raw.stats?.unique_sessions || 0);

      return {
        period: range,
        hasDemoData: hasDemo,
        summary: {
          total,
          answered: Number(raw.stats?.answered || 0),
          noInfo: Number(raw.stats?.no_info || 0),
          outOfScope: Number(raw.stats?.out_of_scope || 0),
          avgMs: Math.round(Number(raw.stats?.avg_ms || 0)),
          p50Ms: Math.round(Number(raw.stats?.p50_ms || 0)),
          p90Ms: Math.round(Number(raw.stats?.p90_ms || 0)),
          uniqueSessions: sessions,
          avgMessagesPerSession: sessions > 0 ? Math.round((total / sessions) * 10) / 10 : 0,
        },
        hourly: raw.hourly,
        weekday: raw.weekday,
        byChannel: raw.byChannel,
        pagination: {
          page: query.page || 1,
          pageSize: query.pageSize || 20,
          total: raw.totalRows,
        },
        rows: raw.rows.map((r) => ({
          id: r.id,
          question: maskPii(r.question),
          confidence: r.confidence || 'baja',
          requiresHuman: Boolean(r.requires_human),
          sourcesCount: Number(r.sources_count || 0),
          rating: r.rating ?? null,
          responseMs: r.response_ms ?? null,
          createdAt: r.created_at,
        })),
      };
    },

    async getTopics(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getTopicsAndQuestions({ ...range, area: query.area }),
        reportsRepository.hasDemoData(),
      ]);

      const maskedQuestions = raw.questions.map((q) => maskPii(q));
      const grouped = new Map();
      for (const q of maskedQuestions) {
        const key = normalizeQuestion(q);
        if (!key) continue;
        const entry = grouped.get(key) || { question: q, count: 0 };
        entry.count += 1;
        grouped.set(key, entry);
      }

      const topQuestions = Array.from(grouped.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);

      return {
        period: range,
        hasDemoData: hasDemo,
        topTopics: raw.topTopics,
        topQuestions,
        topKeywords: extractTopKeywords(maskedQuestions, 20),
      };
    },

    async getGaps(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getGaps({ ...range, area: query.area }),
        reportsRepository.hasDemoData(),
      ]);

      const grouped = new Map();
      for (const r of raw.rawGaps) {
        const masked = maskPii(r.question);
        const key = normalizeQuestion(masked);
        if (!key) continue;
        const prev = grouped.get(key) || {
          latestMessageId: r.id,
          question: masked,
          count: 0,
          handled: Boolean(r.handled),
          lastSeenAt: r.created_at,
        };
        prev.count += 1;
        grouped.set(key, prev);
      }

      return {
        period: range,
        hasDemoData: hasDemo,
        gaps: Array.from(grouped.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 50),
        neverCitedDocs: raw.neverCitedDocs,
        mostCitedDocs: raw.mostCitedDocs,
      };
    },

    async getTickets(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getTicketsReport({ ...range, area: query.area }),
        reportsRepository.hasDemoData(),
      ]);
      const s = raw.summary;
      return {
        period: range,
        hasDemoData: hasDemo,
        summary: {
          total: Number(s.total || 0),
          open: Number(s.open_count || 0),
          inProgress: Number(s.in_progress_count || 0),
          closed: Number(s.closed_count || 0),
          openOver3Days: Number(s.open_over_3d || 0),
          avgResolutionHours: Math.round(Number(s.avg_resolution_hours || 0) * 10) / 10,
          notifiedOk: Number(s.notified_ok || 0),
          notifiedFailed: Number(s.notified_failed || 0),
        },
        daily: raw.daily,
        byArea: raw.byArea,
        rows: raw.rows,
      };
    },

    async getSatisfaction(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getSatisfaction({ ...range, area: query.area }),
        reportsRepository.hasDemoData(),
      ]);
      const s = raw.summary;
      const rated = Number(s.total_rated || 0);
      const totalAnswers = Number(s.total_answers || 0);
      return {
        period: range,
        hasDemoData: hasDemo,
        summary: {
          helpful: Number(s.helpful || 0),
          notHelpful: Number(s.not_helpful || 0),
          helpfulPct: pct(Number(s.helpful || 0), rated),
          notHelpfulPct: pct(Number(s.not_helpful || 0), rated),
          ratingRatePct: pct(rated, totalAnswers),
        },
        daily: raw.daily,
        negativeRows: raw.negativeRows.map((r) => ({
          id: r.id,
          question: maskPii(r.question),
          answer: r.answer,
          confidence: r.confidence || 'baja',
          createdAt: r.created_at,
        })),
      };
    },

    async getDocuments(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getDocumentsReport(range),
        reportsRepository.hasDemoData(),
      ]);
      return {
        period: range,
        hasDemoData: hasDemo,
        summary: raw.summary,
        documents: raw.documents,
      };
    },

    async getAiPerformance(query) {
      const range = resolveDateRange(query);
      const [raw, hasDemo] = await Promise.all([
        reportsRepository.getAiPerformance({ ...range, area: query.area }),
        reportsRepository.hasDemoData(),
      ]);
      return {
        period: range,
        hasDemoData: hasDemo,
        summary: raw.summary,
        modelByDay: raw.modelByDay,
        similarityHistogram: raw.similarityHistogram,
      };
    },

    async exportReport(query) {
      const range = resolveDateRange(query);
      const exec = await buildExecutive({ ...range, area: query.area, compare: false });
      const tickets = await this.getTickets(query);
      const gaps = await this.getGaps(query);
      const docs = await this.getDocuments(query);

      if (query.format === 'xlsx') {
        const buffer = buildXlsxWorkbook([
          {
            name: 'Resumen',
            headers: ['Indicador', 'Valor'],
            rows: [
              ['Total consultas', exec.kpis.totalQueries],
              ['Respondidas con fuente', exec.kpis.answeredWithSources],
              ['Derivadas a humano', exec.kpis.escalatedQueries],
              ['Tasa resolución automática (%)', exec.kpis.autoResolutionPct],
              ['Calificación útil (%)', exec.kpis.helpfulPct],
              ['Tickets creados', exec.kpis.ticketsCreated],
              ['Tiempo medio (ms)', exec.kpis.avgLatencyMs],
            ],
          },
          {
            name: 'Brechas',
            headers: ['Pregunta (enmascarada)', 'Veces', 'Atendida'],
            rows: gaps.gaps.map((g) => [g.question, g.count, g.handled ? 'Sí' : 'No']),
          },
          {
            name: 'Tickets',
            headers: ['Código', 'Área', 'Estado', 'Notificado', 'Creado'],
            rows: tickets.rows.map((r) => [
              r.ticket_code,
              r.suggested_area,
              r.status,
              r.notified ? 'Sí' : 'No',
              r.created_at,
            ]),
          },
          {
            name: 'Documentos',
            headers: ['Código', 'Título', 'Estado', 'Fragmentos', 'Citas en periodo'],
            rows: docs.documents.map((d) => [
              d.doc_code || '',
              d.title,
              d.status,
              d.chunk_count,
              d.citations,
            ]),
          },
        ]);
        return {
          contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          filename: `reporte-itsi-${range.from}-a-${range.to}.xlsx`,
          body: buffer,
        };
      }

      let csv;
      if (query.tab === 'gaps') {
        csv = toUtf8BomCsv(
          ['Pregunta (enmascarada)', 'Veces', 'Atendida'],
          gaps.gaps.map((g) => [g.question, g.count, g.handled ? 'Sí' : 'No']),
        );
      } else if (query.tab === 'tickets') {
        csv = toUtf8BomCsv(
          ['Código', 'Área', 'Estado', 'Notificado', 'Creado'],
          tickets.rows.map((r) => [
            r.ticket_code,
            r.suggested_area,
            r.status,
            r.notified ? 'Sí' : 'No',
            r.created_at,
          ]),
        );
      } else if (query.tab === 'documents') {
        csv = toUtf8BomCsv(
          ['Código', 'Título', 'Estado', 'Fragmentos', 'Citas'],
          docs.documents.map((d) => [
            d.doc_code || '',
            d.title,
            d.status,
            d.chunk_count,
            d.citations,
          ]),
        );
      } else {
        csv = toUtf8BomCsv(
          ['Día', 'Total', 'Respondidas con fuente', 'Derivadas'],
          exec.daily.map((d) => [d.day, d.total, d.answered, d.escalated]),
        );
      }

      return {
        contentType: 'text/csv; charset=utf-8',
        filename: `reporte-${query.tab}-${range.from}-a-${range.to}.csv`,
        body: csv,
      };
    },

    async draftAiSummary(input) {
      const range = resolveDateRange(input);
      const exec = await buildExecutive({ ...range, area: input.area, compare: false });
      const aggregateOnly = {
        periodo: `${range.from} a ${range.to}`,
        totalConsultas: exec.kpis.totalQueries,
        respondidasConFuente: exec.kpis.answeredWithSources,
        derivadas: exec.kpis.escalatedQueries,
        tasaResolucionPct: exec.kpis.autoResolutionPct,
        calificacionUtilPct: exec.kpis.helpfulPct,
        ticketsCreados: exec.kpis.ticketsCreated,
        tiempoMedioMs: exec.kpis.avgLatencyMs,
      };

      if (!llmProvider) {
        return {
          label: 'Redactado con IA a partir de los datos agregados',
          draft: exec.findings.join(' '),
        };
      }

      try {
        const res = await llmProvider.generate({
          systemPrompt:
            'Redacta un resumen ejecutivo institucional en español de máximo 150 palabras usando EXCLUSIVAMENTE los números agregados entregados. No inventes cifras ni menciones datos personales.',
          userPrompt: JSON.stringify(aggregateOnly),
          temperature: 0.2,
        });
        return {
          label: 'Redactado con IA a partir de los datos agregados',
          draft: (res?.text || exec.findings.join(' ')).trim(),
        };
      } catch {
        return {
          label: 'Redactado con IA a partir de los datos agregados',
          draft: exec.findings.join(' '),
        };
      }
    },

    async generateDemoData(actorId) {
      const res = await reportsRepository.generateDemoData();
      await auditService.record({
        userId: actorId,
        action: 'reports.demo_generated',
        entity: 'reports',
        details: res,
      });
      return res;
    },

    async clearDemoData(actorId) {
      const res = await reportsRepository.clearDemoData();
      await auditService.record({
        userId: actorId,
        action: 'reports.demo_cleared',
        entity: 'reports',
        details: res,
      });
      return res;
    },
  };
}
