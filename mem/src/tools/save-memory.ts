import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { Memory, SaveMemoryInput, DeduplicationResult } from '../types/memory';
import { generateEmbedding, embeddingToBuffer } from '../embeddings/engine';
import { checkDuplicate, createRelation } from '../dedup/deduplicator';
import { logger } from '../utils/logger';

function parseTTL(ttl: string): string | null {
  const now = new Date();
  const units: Record<string, number> = {
    h: 3600000,
    d: 86400000,
  };

  const match = ttl.match(/^(\d+)(h|d)$/);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2];
  const ms = value * units[unit];

  return new Date(now.getTime() + ms).toISOString();
}

export async function saveMemory(input: SaveMemoryInput): Promise<DeduplicationResult> {
  const db = getDatabase();
  const tags = input.tags || '';
  const metadata = input.metadata || '{}';
  const category = input.category || 'general';
  const namespace = input.namespace || 'default';

  // Check for duplicates
  const dedupResult = await checkDuplicate(input.content, namespace);

  if (dedupResult.isDuplicate && dedupResult.existingMemoryId) {
    const existing = db.prepare(
      'SELECT * FROM memories WHERE id = ?'
    ).get(dedupResult.existingMemoryId) as Memory;

    return {
      action: 'duplicate_found',
      memory: existing,
      related_memory_id: dedupResult.existingMemoryId,
      similarity_score: dedupResult.similarityScore,
    };
  }

  // Generate embedding
  let embeddingBuffer: Buffer | null = null;
  try {
    const embedding = await generateEmbedding(input.content);
    embeddingBuffer = embeddingToBuffer(embedding);
  } catch (error) {
    logger.warn('Embedding generation failed, saving without embedding:', error);
  }

  // Parse TTL
  const expiresAt = input.ttl && input.ttl !== 'never' ? parseTTL(input.ttl) : null;

  const id = uuidv4();

  logger.debug(`Saving memory: ${id} from source: ${input.source}`);

  const stmt = db.prepare(`
    INSERT INTO memories (id, content, source, tags, metadata, category, namespace, embedding, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(id, input.content, input.source, tags, metadata, category, namespace, embeddingBuffer, expiresAt);

  // If related memory found, create relation
  if (dedupResult.isRelated && dedupResult.existingMemoryId) {
    createRelation(id, dedupResult.existingMemoryId, 'similar', dedupResult.similarityScore!);
  }

  const saved = db.prepare('SELECT * FROM memories WHERE id = ?').get(id) as Memory;

  logger.info(`Memory saved: ${id} (category: ${category}, namespace: ${namespace})`);

  return {
    action: dedupResult.isRelated ? 'related_found' : 'created',
    memory: saved,
    related_memory_id: dedupResult.existingMemoryId,
    similarity_score: dedupResult.similarityScore,
  };
}
