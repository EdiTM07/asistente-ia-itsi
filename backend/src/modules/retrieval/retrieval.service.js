/**
 * Creates the retrieval service: embeds the user query and retrieves matching chunks and key facts.
 * @param {{
 *   retrievalRepository: ReturnType<import('./retrieval.repository.js').createRetrievalRepository>,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   settingsService: { getAll: () => Promise<Record<string, unknown>> }
 * }} deps
 */
export function createRetrievalService({
  retrievalRepository,
  embeddingProvider,
  settingsService,
}) {
  return {
    /**
     * Retrieves relevant official document chunks and key facts for a query string.
     * @param {{ queryText: string }} input
     */
    async retrieve({ queryText }) {
      const settings = await settingsService.getAll();
      const minSimilarity = Number(settings.similarity_threshold ?? 0.55);
      const topK = Number(settings.retrieval_top_k ?? 4);

      const [queryEmbedding] = await embeddingProvider.embed([queryText], {
        taskType: 'RETRIEVAL_QUERY',
      });

      const [chunks, keyFacts] = await Promise.all([
        retrievalRepository.matchChunks({ queryEmbedding, matchCount: topK, minSimilarity }),
        retrievalRepository.matchKeyFacts({ queryEmbedding, matchCount: topK, minSimilarity }),
      ]);

      const similarities = [
        ...chunks.map((c) => c.similarity),
        ...keyFacts.map((f) => f.similarity),
      ];
      const topSimilarity = similarities.length > 0 ? Math.max(...similarities) : 0;

      return {
        chunks,
        keyFacts,
        topSimilarity,
        thresholdUsed: minSimilarity,
      };
    },
  };
}
