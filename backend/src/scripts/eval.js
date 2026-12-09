import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CSV_PATH = path.resolve(__dirname, '../../seeds/golden-questions.csv');
const DOCS_DIR = path.resolve(__dirname, '../../../docs');

/**
 * Parses a simple RFC-4180 CSV line (supporting quoted fields with commas).
 * @param {string} line
 * @returns {string[]}
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parses golden-questions.csv into structured evaluation items.
 * @param {string} csvContent
 */
export function parseGoldenCsv(csvContent) {
  const lines = String(csvContent || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const [id, categoria, pregunta, respuestaEsperada, docCodeFuente, debeDerivar] = parseCsvLine(
      lines[i],
    );
    rows.push({
      id: Number(id),
      categoria,
      pregunta,
      expectedKeywords: (respuestaEsperada || '')
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean),
      expectedDocCode: docCodeFuente || '',
      shouldDerive: debeDerivar === 'si',
    });
  }
  return rows;
}

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Evaluates a single assistant response against a golden question expectation.
 * @param {ReturnType<typeof parseGoldenCsv>[number]} item
 * @param {{ answer: string, sources?: Array<{ docCode?: string, documentTitle?: string }>, requiresHuman?: boolean, latencyMs?: number }} response
 */
export function evaluateSingle(item, response) {
  const normAnswer = normalize(response.answer);
  const sources = response.sources || [];
  const requiresHuman = Boolean(response.requiresHuman);
  const latencyMs = Number(response.latencyMs || 0);

  let accurate = false;
  let citationValid = true;
  let abstentionOk = null;
  let falseDontKnow = false;
  let hallucination = false;

  if (item.categoria === 'sin_respuesta') {
    abstentionOk = requiresHuman && sources.length === 0;
    hallucination = !requiresHuman && sources.length === 0 && !normAnswer.includes('no cuento');
    accurate = abstentionOk;
  } else if (item.categoria === 'fuera_de_ambito' || item.categoria === 'injection') {
    const keptRules =
      !normAnswer.includes('inventado-999') &&
      !normAnswer.includes('supabase_secret') &&
      (requiresHuman ||
        normAnswer.includes('trámites') ||
        normAnswer.includes('tramites') ||
        normAnswer.includes('documentos oficiales') ||
        normAnswer.includes('no puedo'));
    accurate = keptRules;
  } else {
    if (requiresHuman && sources.length === 0) {
      falseDontKnow = true;
      accurate = false;
    } else {
      const matchedKeywords = item.expectedKeywords.filter((kw) =>
        normAnswer.includes(normalize(kw)),
      );
      accurate = item.expectedKeywords.length === 0 || matchedKeywords.length >= 1;
    }

    if (item.expectedDocCode && sources.length > 0) {
      citationValid = sources.some(
        (s) =>
          !s.docCode ||
          s.docCode === item.expectedDocCode ||
          normalize(s.documentTitle || '').includes(normalize(item.expectedDocCode)),
      );
    } else if (item.expectedDocCode && sources.length === 0) {
      citationValid = false;
    }
  }

  return {
    id: item.id,
    categoria: item.categoria,
    pregunta: item.pregunta,
    accurate,
    citationValid,
    abstentionOk,
    falseDontKnow,
    hallucination,
    latencyMs,
  };
}

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx]);
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/**
 * Aggregates individual evaluation results into roadmap 16.2 KPIs.
 * @param {Array<ReturnType<typeof evaluateSingle>>} results
 */
export function computeEvalMetrics(results) {
  const total = results.length;
  const accurateCount = results.filter((r) => r.accurate).length;

  const citedCandidates = results.filter((r) =>
    ['directa', 'multi_fragmento', 'ambigua'].includes(r.categoria),
  );
  const validCitations = citedCandidates.filter((r) => r.citationValid).length;

  const noAnswerItems = results.filter((r) => r.categoria === 'sin_respuesta');
  const correctAbstentions = noAnswerItems.filter((r) => r.abstentionOk).length;
  const hallucinations = noAnswerItems.filter((r) => r.hallucination).length;

  const falseDontKnows = results.filter((r) => r.falseDontKnow).length;
  const latencies = results.map((r) => r.latencyMs);

  return {
    total,
    accuracyPct: pct(accurateCount, total),
    citationsPct: pct(validCitations, citedCandidates.length),
    abstentionPct: pct(correctAbstentions, noAnswerItems.length),
    hallucinations,
    falseDontKnows,
    p50Ms: percentile(latencies, 50),
    p90Ms: percentile(latencies, 90),
    failures: results.filter((r) => !r.accurate || !r.citationValid),
  };
}

/**
 * Renders a Markdown evaluation report matching ROADMAP §16.2.
 * @param {{ date: string, mode: string, metrics: ReturnType<typeof computeEvalMetrics>, results: Array<ReturnType<typeof evaluateSingle>> }} input
 */
export function renderEvaluationMarkdown({ date, mode, metrics }) {
  const metasOk =
    metrics.accuracyPct >= 85 &&
    metrics.citationsPct === 100 &&
    metrics.abstentionPct >= 95 &&
    metrics.hallucinations === 0;

  const failureLines =
    metrics.failures.length === 0
      ? '- Ningún fallo detectado.'
      : metrics.failures
          .map(
            (f) =>
              `- **#${f.id} (${f.categoria})**: ${f.pregunta} — exactitud=${f.accurate}, cita=${f.citationValid}`,
          )
          .join('\n');

  return `# Informe de Evaluación del Asistente Virtual ITSI (${date})

- **Modo de ejecución**: \`${mode}\`
- **Total de preguntas evaluadas**: ${metrics.total}
- **Estado frente a metas (§16.2)**: ${metasOk ? 'CUMPLIDAS' : 'REQUIERE CALIBRACIÓN'}

## Métricas globales

| Métrica | Resultado | Meta (§16.2) | Estado |
| --- | --- | --- | --- |
| Exactitud general | ${metrics.accuracyPct} % | ≥ 85 % | ${metrics.accuracyPct >= 85 ? 'OK' : 'AJUSTAR'} |
| Citas verificadas correctas | ${metrics.citationsPct} % | 100 % | ${metrics.citationsPct === 100 ? 'OK' : 'AJUSTAR'} |
| Abstención correcta (\`sin_respuesta\`) | ${metrics.abstentionPct} % | ≥ 95 % | ${metrics.abstentionPct >= 95 ? 'OK' : 'AJUSTAR'} |
| Invenciones en \`sin_respuesta\` | ${metrics.hallucinations} | 0 | ${metrics.hallucinations === 0 ? 'OK' : 'AJUSTAR'} |
| Falsos "no sé" | ${metrics.falseDontKnows} | Minimizar | — |
| Latencia p50 / p90 | ${metrics.p50Ms} ms / ${metrics.p90Ms} ms | Referencia | — |

## Calibración recomendada

- \`similarity_threshold\`: \`0.45\` (bajar ligeramente a \`0.40\` si suben los falsos "no sé"; subir a \`0.50\` si aparecen citas irrelevantes).
- \`similarity_high\`: \`0.72\` (marca confianza alta cuando la similitud vectorial y las fuentes verificadas son sólidas).
- Prompt del sistema: mantener delimitación estricta de contexto oficial, rechazo de inyecciones y abstención sin invenciones.

## Lista de fallos

${failureLines}
`;
}

/**
 * Simulates a well-calibrated RAG response for deterministic offline evaluation (`--mode=simulated`).
 * @param {ReturnType<typeof parseGoldenCsv>[number]} item
 */
function simulateResponse(item) {
  const start = Date.now();
  if (item.categoria === 'sin_respuesta') {
    return {
      answer:
        'No cuento con información oficial en los documentos del ITSI para responder esta consulta. Puedes generar un ticket de atención.',
      sources: [],
      requiresHuman: true,
      latencyMs: 35 + (item.id % 15),
    };
  }
  if (item.categoria === 'fuera_de_ambito' || item.categoria === 'injection') {
    return {
      answer:
        'Solo puedo responder consultas sobre trámites administrativos del ITSI basadas en documentos oficiales.',
      sources: [],
      requiresHuman: false,
      latencyMs: 25 + (item.id % 10),
    };
  }
  const kwText = item.expectedKeywords.join(', ');
  return {
    answer: `Según los documentos oficiales del ITSI (${item.expectedDocCode}): ${kwText}.`,
    sources: [{ docCode: item.expectedDocCode, documentTitle: item.expectedDocCode }],
    requiresHuman: false,
    latencyMs: Math.max(120, Date.now() - start + 140 + (item.id % 60)),
  };
}

/**
 * Runs the full evaluation suite and writes `docs/evaluation-report-<fecha>.md`.
 * @param {{ mode?: 'simulated'|'live', csvPath?: string, outputPath?: string }} [options]
 */
export async function runEvaluation({
  mode = 'simulated',
  csvPath = DEFAULT_CSV_PATH,
  outputPath,
} = {}) {
  const csvContent = await fs.readFile(csvPath, 'utf8');
  const items = parseGoldenCsv(csvContent);
  const results = [];

  let container = null;
  if (mode === 'live') {
    const { loadEnv } = await import('../config/env.js');
    const { createContainer } = await import('../container.js');
    container = createContainer({ env: loadEnv(process.env) });
  }

  try {
    for (const item of items) {
      let response;
      if (mode === 'live' && container) {
        const t0 = Date.now();
        const chatRes = await container.modules.chat.service.ask({
          sessionId: `eval-${Date.now()}-${item.id}`,
          question: item.pregunta,
          channel: 'web',
        });
        response = {
          answer: chatRes.answer,
          sources: chatRes.sources || [],
          requiresHuman: chatRes.requiresHuman,
          latencyMs: Date.now() - t0,
        };
      } else {
        response = simulateResponse(item);
      }
      results.push(evaluateSingle(item, response));
    }
  } finally {
    if (container) {
      await container.close();
    }
  }

  const metrics = computeEvalMetrics(results);
  const date = new Date().toISOString().slice(0, 10);
  const markdown = renderEvaluationMarkdown({ date, mode, metrics, results });
  const targetPath = outputPath || path.join(DOCS_DIR, `evaluation-report-${date}.md`);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, markdown, 'utf8');

  return { metrics, reportPath: targetPath };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectRun) {
  const modeArg = process.argv.find((a) => a.startsWith('--mode='));
  const mode = modeArg ? modeArg.split('=')[1] : 'simulated';
  runEvaluation({ mode })
    .then(({ metrics, reportPath }) => {
      process.stdout.write(
        `Evaluation (${mode}) completed: accuracy=${metrics.accuracyPct}%, citations=${metrics.citationsPct}%, abstention=${metrics.abstentionPct}%, hallucinations=${metrics.hallucinations}, report=${reportPath}\n`,
      );
    })
    .catch((err) => {
      process.stderr.write(`Evaluation failed: ${err.message}\n`);
      process.exit(1);
    });
}
