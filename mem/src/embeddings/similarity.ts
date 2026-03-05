export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

export interface SimilarityResult {
  id: string;
  score: number;
}

export function findSimilar(
  queryEmbedding: Float32Array,
  candidates: Array<{ id: string; embedding: Float32Array }>,
  threshold: number = 0.5,
  limit: number = 10
): SimilarityResult[] {
  const results: SimilarityResult[] = [];

  for (const candidate of candidates) {
    const score = cosineSimilarity(queryEmbedding, candidate.embedding);
    if (score >= threshold) {
      results.push({ id: candidate.id, score });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
