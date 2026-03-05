import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { generateEmbedding, embeddingToBuffer, bufferToEmbedding } from '../embeddings/engine';
import { cosineSimilarity } from '../embeddings/similarity';
import { Memory } from '../types/memory';
import { logger } from '../utils/logger';

export interface DedupCheckResult {
  isDuplicate: boolean;
  isRelated: boolean;
  existingMemoryId?: string;
  similarityScore?: number;
}

export async function checkDuplicate(
  content: string,
  namespace: string = 'default'
): Promise<DedupCheckResult> {
  const db = getDatabase();

  try {
    // Generate embedding for the new content
    const newEmbedding = await generateEmbedding(content);

    // Get all memories in same namespace that have embeddings
    const existing = db.prepare(
      'SELECT id, embedding FROM memories WHERE namespace = ? AND deleted_at IS NULL AND embedding IS NOT NULL'
    ).all(namespace) as Array<{ id: string; embedding: Buffer }>;

    let highestScore = 0;
    let matchId: string | undefined;

    for (const row of existing) {
      const existingEmbedding = bufferToEmbedding(row.embedding);
      const score = cosineSimilarity(newEmbedding, existingEmbedding);

      if (score > highestScore) {
        highestScore = score;
        matchId = row.id;
      }
    }

    // Similarity > 0.9 = duplicate
    if (highestScore > 0.9 && matchId) {
      logger.info(`Duplicate detected (score: ${highestScore.toFixed(3)}) with memory: ${matchId}`);
      return {
        isDuplicate: true,
        isRelated: false,
        existingMemoryId: matchId,
        similarityScore: highestScore,
      };
    }

    // Similarity 0.7-0.9 = related
    if (highestScore > 0.7 && matchId) {
      logger.info(`Related memory found (score: ${highestScore.toFixed(3)}) with memory: ${matchId}`);
      return {
        isDuplicate: false,
        isRelated: true,
        existingMemoryId: matchId,
        similarityScore: highestScore,
      };
    }

    // Below 0.7 = new unique memory
    return { isDuplicate: false, isRelated: false };
  } catch (error) {
    // If embedding fails, skip dedup and allow save
    logger.warn('Dedup check failed, allowing save:', error);
    return { isDuplicate: false, isRelated: false };
  }
}

export function createRelation(
  memoryId: string,
  relatedMemoryId: string,
  relationType: 'similar' | 'duplicate' | 'updated',
  similarityScore: number
): void {
  const db = getDatabase();
  const id = uuidv4();

  db.prepare(`
    INSERT INTO memory_relations (id, memory_id, related_memory_id, relation_type, similarity_score)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, memoryId, relatedMemoryId, relationType, similarityScore);

  logger.debug(`Created relation: ${memoryId} -> ${relatedMemoryId} (${relationType}, ${similarityScore.toFixed(3)})`);
}
