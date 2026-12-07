/**
 * Port contract for structured JSON generation from an LLM provider.
 *
 * @typedef {Object} LlmUsage
 * @property {number} [tokensIn]
 * @property {number} [tokensOut]
 *
 * @typedef {Object} LlmGenerateJsonInput
 * @property {string} systemPrompt
 * @property {string} userPrompt
 * @property {number} temperature
 * @property {Record<string, unknown>} jsonSchema
 *
 * @typedef {Object} LlmGenerateJsonResult
 * @property {Record<string, unknown>} json
 * @property {string} model
 * @property {boolean} [usedFallback]
 * @property {LlmUsage} [usage]
 *
 * @typedef {Object} LlmProvider
 * @property {(input: LlmGenerateJsonInput) => Promise<LlmGenerateJsonResult>} generateJson
 */

export {};
