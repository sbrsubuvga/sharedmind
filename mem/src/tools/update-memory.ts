import { getDatabase } from '../db/connection';
import { Memory, UpdateMemoryInput } from '../types/memory';
import { generateEmbedding, embeddingToBuffer } from '../embeddings/engine';
import { logger } from '../utils/logger';

export async function updateMemory(input: UpdateMemoryInput): Promise<{ success: boolean; memory?: Memory; message: string }> {
  const db = getDatabase();

  logger.debug(`Updating memory: ${input.id}`);

  const existing = db.prepare(
    'SELECT * FROM memories WHERE id = ? AND deleted_at IS NULL'
  ).get(input.id) as Memory | undefined;

  if (!existing) {
    logger.warn(`Memory not found: ${input.id}`);
    return { success: false, message: `Memory with id '${input.id}' not found.` };
  }

  const updates: string[] = [];
  const params: unknown[] = [];

  if (input.content !== undefined) {
    updates.push('content = ?');
    params.push(input.content);
  }

  if (input.tags !== undefined) {
    updates.push('tags = ?');
    params.push(input.tags);
  }

  if (input.metadata !== undefined) {
    updates.push('metadata = ?');
    params.push(input.metadata);
  }

  if (input.category !== undefined) {
    updates.push('category = ?');
    params.push(input.category);
  }

  if (input.namespace !== undefined) {
    updates.push('namespace = ?');
    params.push(input.namespace);
  }

  if (updates.length === 0) {
    return { success: false, message: 'No fields to update.' };
  }

  // Re-generate embedding if content changed
  if (input.content !== undefined) {
    try {
      const embedding = await generateEmbedding(input.content);
      updates.push('embedding = ?');
      params.push(embeddingToBuffer(embedding));
    } catch (error) {
      logger.warn('Embedding re-generation failed during update:', error);
    }
  }

  // Increment version and update timestamp
  updates.push('version = version + 1');
  updates.push("updated_at = datetime('now')");

  params.push(input.id);

  const sql = `UPDATE memories SET ${updates.join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...params);

  const updated = db.prepare('SELECT * FROM memories WHERE id = ?').get(input.id) as Memory;

  logger.info(`Memory updated: ${input.id} (version: ${updated.version})`);
  return { success: true, memory: updated, message: `Memory '${input.id}' updated to version ${updated.version}.` };
}
