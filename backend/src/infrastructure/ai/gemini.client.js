import { GoogleGenAI } from '@google/genai';

/**
 * Creates a configured Google GenAI SDK client, or returns null if `apiKey` is absent.
 * @param {{ apiKey?: string }} config
 * @returns {import('@google/genai').GoogleGenAI | null}
 */
export function createGeminiClient({ apiKey }) {
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}
