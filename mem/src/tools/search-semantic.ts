import { getDatabase } from '../db/connection';
import { MemoryWithScore, SearchSemanticInput } from '../types/memory';
import { generateEmbedding, bufferToEmbedding } from '../embeddings/engine';
import { cosineSimilarity } from '../embeddings/similarity';
import { logger } from '../utils/logger';

export async function searchSemantic(input: SearchSemanticInput): Promise<MemoryWithScore[]> {
  const db = getDatabase();
  const limit = Math.min(100, Math.max(1, input.limit || 10));
  const threshold = input.threshold ?? 0.5;

  logger.debug(`Semantic search: query="${input.query}", threshold=${threshold}`);

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(input.query);

  // Build SQL to get memories with embeddings
  let sql = 'SELECT * FROM memories WHERE deleted_at IS NULL AND is_visible = 1 AND embedding IS NOT NULL';
  const params: unknown[] = [];

  if (input.source) {
    sql += ' AND source = ?';
    params.push(input.source);
  }

  if (input.category) {
    sql += ' AND category = ?';
    params.push(input.category);
  }

  if (input.namespace) {
    sql += ' AND namespace = ?';
    params.push(input.namespace);
  }

  const rows = db.prepare(sql).all(...params) as Array<any>;

  // Calculate similarity scores
  const scored: MemoryWithScore[] = [];

  for (const row of rows) {
    if (!row.embedding) continue;

    const memEmbedding = bufferToEmbedding(row.embedding);
    const score = cosineSimilarity(queryEmbedding, memEmbedding);

    if (score >= threshold) {
      scored.push({
        ...row,
        similarity_score: Math.round(score * 1000) / 1000,
      });
    }
  }

  // Sort by similarity descending, then by recency
  scored.sort((a, b) => {
    if (Math.abs(a.similarity_score - b.similarity_score) < 0.01) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return b.similarity_score - a.similarity_score;
  });

  const results = scored.slice(0, limit);

  logger.info(`Semantic search found ${results.length} results for query: "${input.query}"`);
  return results;
}
