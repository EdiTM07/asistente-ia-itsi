import { describe, it, expect } from 'vitest';
import {
  computeFinalConfidence,
  filterVerifiedSources,
} from '../../../src/core/domain/confidence.js';

describe('confidence and source verification domain rules', () => {
  it('picks the lower of model confidence and similarity-derived confidence', () => {
    expect(
      computeFinalConfidence({
        modelConfidence: 'alta',
        topSimilarity: 0.85,
        similarityThreshold: 0.55,
        similarityHigh: 0.72,
      }),
    ).toBe('alta');

    expect(
      computeFinalConfidence({
        modelConfidence: 'alta',
        topSimilarity: 0.65,
        similarityThreshold: 0.55,
        similarityHigh: 0.72,
      }),
    ).toBe('media');

    expect(
      computeFinalConfidence({
        modelConfidence: 'baja',
        topSimilarity: 0.9,
        similarityThreshold: 0.55,
        similarityHigh: 0.72,
      }),
    ).toBe('baja');
  });

  it('keeps only verified retrieved chunk/key-fact IDs and discards invented citations', () => {
    const { verifiedChunkIds, verifiedSources } = filterVerifiedSources({
      sourceIds: ['chunk-1', 'invented-999', 'chunk-1', 'fact-1'],
      chunks: [
        {
          id: 'chunk-1',
          documentTitle: 'Matrícula',
          section: 'Requisitos',
          validFrom: '2026-02-01',
          content: 'Presentar cédula.',
        },
      ],
      keyFacts: [
        {
          id: 'fact-1',
          topic: 'matrícula',
          factLabel: 'plazo',
          factValue: '2026-03-15',
          validFrom: '2026-02-01',
        },
      ],
    });

    expect(verifiedChunkIds).toEqual(['chunk-1']);
    expect(verifiedSources).toHaveLength(2);
    expect(verifiedSources.map((s) => s.chunkId)).toEqual(['chunk-1', 'fact-1']);
  });
});
