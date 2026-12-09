function normalizeForCompare(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str) {
  return new Set(
    normalizeForCompare(str)
      .split(' ')
      .filter((w) => w.length >= 3),
  );
}

function bigrams(str) {
  const clean = normalizeForCompare(str).replace(/\s+/g, ' ');
  const set = new Set();
  for (let i = 0; i < clean.length - 1; i += 1) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

/**
 * Computes combined Jaccard token + Dice bigram similarity in [0, 1].
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function titleSimilarity(a, b) {
  const normA = normalizeForCompare(a);
  const normB = normalizeForCompare(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokA = tokenize(a);
  const tokB = tokenize(b);
  let tokInter = 0;
  for (const t of tokA) {
    if (tokB.has(t)) tokInter += 1;
  }
  const tokUnion = new Set([...tokA, ...tokB]).size;
  const jaccard = tokUnion > 0 ? tokInter / tokUnion : 0;

  const biA = bigrams(a);
  const biB = bigrams(b);
  let biInter = 0;
  for (const g of biA) {
    if (biB.has(g)) biInter += 1;
  }
  const dice = biA.size + biB.size > 0 ? (2 * biInter) / (biA.size + biB.size) : 0;

  return Math.round((0.6 * jaccard + 0.4 * dice) * 1000) / 1000;
}

/**
 * Finds the closest existing active document to suggest a new version ("¿Es una nueva versión de X?").
 * @param {string} candidateTitle
 * @param {Array<{ id: string, docCode: string, title: string, version: string, status: string }>} existingDocs
 * @param {number} [threshold=0.5]
 */
export function findLikelyVersionMatch(candidateTitle, existingDocs = [], threshold = 0.5) {
  let best = null;
  for (const doc of existingDocs) {
    if (doc.status !== 'vigente') continue;
    const sim = titleSimilarity(candidateTitle, doc.title);
    if (sim >= threshold && (!best || sim > best.similarity)) {
      best = {
        documentId: doc.id,
        docCode: doc.docCode,
        title: doc.title,
        version: doc.version,
        similarity: sim,
      };
    }
  }
  return best;
}

/**
 * Increments a document version string cleanly (e.g. `v1` -> `v2`, `1.0` -> `v2`).
 * @param {string | null | undefined} currentVersion
 * @returns {string}
 */
export function nextDocumentVersion(currentVersion) {
  if (!currentVersion) return 'v1';
  const vMatch = String(currentVersion)
    .trim()
    .match(/^v(\d+)$/i);
  if (vMatch) {
    return `v${Number(vMatch[1]) + 1}`;
  }
  const numMatch = String(currentVersion)
    .trim()
    .match(/^(\d+)(?:\.\d+)?$/);
  if (numMatch) {
    return `v${Number(numMatch[1]) + 1}`;
  }
  return `v2`;
}
