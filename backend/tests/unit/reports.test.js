import { describe, it, expect, vi } from 'vitest';
import {
  computeDelta,
  computePreviousPeriod,
  extractTopKeywords,
  generateRuleFindings,
  normalizeQuestion,
  toUtf8BomCsv,
} from '../../src/modules/reports/reports.utils.js';
import { buildXlsxWorkbook } from '../../src/modules/reports/xlsx-builder.js';
import { reportQuerySchema } from '../../src/modules/reports/reports.schemas.js';
import { createReportsService } from '../../src/modules/reports/reports.service.js';

describe('reports utils & xlsx builder', () => {
  it('normalizes Spanish questions and extracts keywords without stopwords', () => {
    expect(normalizeQuestion('¿Cuáles son los REQUISITOS de matrícula?')).toBe(
      'cuales son los requisitos de matricula',
    );
    const kws = extractTopKeywords(
      ['¿Requisitos de matrícula ordinaria?', '¿Cuándo inicia la matrícula?'],
      5,
    );
    expect(kws[0]).toEqual({ keyword: 'matricula', count: 2 });
  });

  it('computes previous period, deltas, and rule-based findings', () => {
    expect(computePreviousPeriod('2026-12-01', '2026-12-10')).toEqual({
      from: '2026-11-21',
      to: '2026-11-30',
    });
    expect(computeDelta(120, 100)).toEqual({ previous: 100, pct: 20, direction: 'up' });
    const findings = generateRuleFindings({
      totalQueries: 50,
      autoResolutionPct: 84,
      escalatedQueries: 8,
      ticketsCreated: 4,
      helpfulPct: 90,
      ratedCount: 20,
      avgLatencyMs: 640,
      openTicketsOver3Days: 1,
    });
    expect(findings.length).toBeGreaterThanOrEqual(4);
    expect(findings.some((f) => f.includes('84 %'))).toBe(true);
  });

  it('generates UTF-8 BOM CSV and valid ZIP-based .xlsx buffer', () => {
    const csv = toUtf8BomCsv(['Título', 'Total'], [['Matrícula', 10]]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Matrícula,10');

    const buf = buildXlsxWorkbook([
      { name: 'Resumen', headers: ['Indicador', 'Valor'], rows: [['Consultas', 42]] },
    ]);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf.length).toBeGreaterThan(200);
  });

  it('rejects date ranges over 365 days', () => {
    const res = reportQuerySchema.safeParse({ from: '2024-01-01', to: '2026-01-01' });
    expect(res.success).toBe(false);
  });

  it('sends ONLY aggregated numbers to llmProvider in draftAiSummary and masks PII in usage', async () => {
    const llmProvider = {
      generate: vi.fn().mockResolvedValue({ text: 'Resumen ejecutivo de prueba.' }),
    };
    const repo = {
      hasDemoData: vi.fn().mockResolvedValue(false),
      getExecutiveSummary: vi.fn().mockResolvedValue({
        totals: {
          total_queries: 10,
          answered_with_sources: 8,
          escalated_queries: 2,
          helpful_count: 5,
          rated_count: 6,
          avg_latency_ms: 500,
        },
        daily: [],
        confidence: [],
        tickets: { tickets_created: 2, open_over_3d: 0 },
      }),
      getUsageBreakdown: vi.fn().mockResolvedValue({
        hourly: [],
        weekday: [],
        stats: {
          total: 1,
          answered: 1,
          out_of_scope: 0,
          no_info: 0,
          avg_ms: 400,
          p50_ms: 400,
          p90_ms: 400,
          unique_sessions: 1,
        },
        byChannel: [],
        rows: [
          {
            id: 'm1',
            question: 'Mi correo es ana@itsi.edu.ec y mi cédula 1712345678',
            confidence: 'alta',
            requires_human: false,
            sources_count: 1,
            rating: 1,
            response_ms: 400,
            created_at: '2026-12-08T12:00:00Z',
          },
        ],
        totalRows: 1,
      }),
    };

    const service = createReportsService({
      reportsRepository: repo,
      settingsService: { getSettings: vi.fn().mockResolvedValue({ institution_name: 'ITSI' }) },
      llmProvider,
      auditService: { record: vi.fn() },
    });

    const usage = await service.getUsage({ from: '2026-12-01', to: '2026-12-08' });
    expect(usage.rows[0].question).not.toContain('ana@itsi.edu.ec');
    expect(usage.rows[0].question).not.toContain('1712345678');

    const aiSummary = await service.draftAiSummary({ from: '2026-12-01', to: '2026-12-08' });
    expect(aiSummary.draft).toBe('Resumen ejecutivo de prueba.');
    const sentPrompt = llmProvider.generate.mock.calls[0][0].userPrompt;
    expect(sentPrompt).not.toContain('ana@itsi.edu.ec');
    expect(sentPrompt).toContain('"totalConsultas":10');
  });
});
