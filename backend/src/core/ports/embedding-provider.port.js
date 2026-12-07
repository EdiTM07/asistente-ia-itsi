/**
 * Port contract for generating normalized 768-dimension text embeddings.
 *
 * @typedef {'RETRIEVAL_DOCUMENT'|'RETRIEVAL_QUERY'} EmbeddingTaskType
 *
 * @typedef {Object} EmbeddingProvider
 * @property {(texts: string[], opts: { taskType: EmbeddingTaskType }) => Promise<number[][]>} embed
 * @property {number} dimensions
 * @property {string} modelName
 */

export {};
