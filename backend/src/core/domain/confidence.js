const CONFIDENCE_RANK = Object.freeze({
  baja: 0,
  media: 1,
  alta: 2,
});

/**
 * Derives the maximum allowed confidence level from top vector similarity.
 * @param {{ topSimilarity: number, similarityThreshold: number, similarityHigh: number }} params
 * @returns {'alta'|'media'|'baja'}
 */
export function confidenceFromSimilarity({ topSimilarity, similarityThreshold, similarityHigh }) {
  if (topSimilarity >= similarityHigh) {
    return 'alta';
  }
  if (topSimilarity >= similarityThreshold) {
    return 'media';
  }
  return 'baja';
}

/**
 * Computes final confidence as the LOWER of the LLM-reported confidence and similarity-derived confidence.
 * @param {{ modelConfidence: string, topSimilarity: number, similarityThreshold: number, similarityHigh: number }} params
 * @returns {'alta'|'media'|'baja'}
 */
export function computeFinalConfidence({
  modelConfidence,
  topSimilarity,
  similarityThreshold,
  similarityHigh,
}) {
  const normalizedModel =
    modelConfidence in CONFIDENCE_RANK
      ? /** @type {'alta'|'media'|'baja'} */ (modelConfidence)
      : 'baja';
  const similarityConf = confidenceFromSimilarity({
    topSimilarity,
    similarityThreshold,
    similarityHigh,
  });

  return CONFIDENCE_RANK[normalizedModel] <= CONFIDENCE_RANK[similarityConf]
    ? normalizedModel
    : similarityConf;
}

/**
 * Filters LLM-cited `sourceIds` against actually retrieved chunk/key-fact IDs, discarding any hallucinated IDs.
 * @param {{
 *   sourceIds: unknown,
 *   chunks: Array<{ id: string, documentTitle: string, section: string | null, validFrom: string | null, content: string }>,
 *   keyFacts: Array<{ id: string, topic: string, factLabel: string, factValue: string, validFrom: string | null }>
 * }} params
 * @returns {{
 *   verifiedChunkIds: string[],
 *   verifiedSources: Array<{ chunkId: string, documentTitle: string, section: string | null, validFrom: string | null, excerpt: string }>
 * }}
 */
export function filterVerifiedSources({ sourceIds, chunks = [], keyFacts = [] }) {
  const citedList = Array.isArray(sourceIds) ? sourceIds.map((id) => String(id).trim()) : [];
  const seen = new Set();
  const chunkMap = new Map(chunks.map((c) => [c.id, c]));
  const factMap = new Map(keyFacts.map((f) => [f.id, f]));

  const verifiedChunkIds = [];
  const verifiedSources = [];

  for (const id of citedList) {
    if (!id || seen.has(id)) {
      continue;
    }
    const chunk = chunkMap.get(id);
    if (chunk) {
      seen.add(id);
      verifiedChunkIds.push(chunk.id);
      verifiedSources.push({
        chunkId: chunk.id,
        documentTitle: chunk.documentTitle,
        section: chunk.section,
        validFrom: chunk.validFrom,
        uploadedAt: chunk.uploadedAt || null,
        excerpt: chunk.content,
      });
      continue;
    }

    const fact = factMap.get(id);
    if (fact) {
      seen.add(id);
      verifiedSources.push({
        chunkId: fact.id,
        documentTitle: `Dato clave: ${fact.topic}`,
        section: fact.factLabel,
        validFrom: fact.validFrom,
        excerpt: `${fact.factLabel}: ${fact.factValue}`,
      });
    }
  }

  return { verifiedChunkIds, verifiedSources };
}
