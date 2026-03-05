import { getDatabase } from '../db/connection';
import { DeleteMemoryInput } from '../types/memory';
import { logger } from '../utils/logger';

export function deleteMemory(input: DeleteMemoryInput): { success: boolean; message: string } {
  const db = getDatabase();

  logger.debug(`Deleting memory: ${input.id} (permanent: ${input.permanent || false})`);

  const existing = db.prepare('SELECT id, deleted_at FROM memories WHERE id = ?').get(input.id) as
    | { id: string; deleted_at: string | null }
    | undefined;

  if (!existing) {
    logger.warn(`Memory not found: ${input.id}`);
    return { success: false, message: `Memory with id '${input.id}' not found.` };
  }

  if (input.permanent) {
    // Hard delete — permanently remove from database
    db.prepare('DELETE FROM memories WHERE id = ?').run(input.id);
    db.prepare('DELETE FROM memory_relations WHERE memory_id = ? OR related_memory_id = ?').run(input.id, input.id);
    logger.info(`Memory permanently deleted: ${input.id}`);
    return { success: true, message: `Memory '${input.id}' permanently deleted.` };
  }

  // Soft delete — set deleted_at timestamp
  if (existing.deleted_at) {
    return { success: false, message: `Memory '${input.id}' is already deleted. Use permanent=true to permanently remove.` };
  }

  db.prepare("UPDATE memories SET deleted_at = datetime('now') WHERE id = ?").run(input.id);

  logger.info(`Memory soft-deleted: ${input.id}`);
  return { success: true, message: `Memory '${input.id}' deleted (recoverable for 30 days). Use permanent=true to permanently remove.` };
}
