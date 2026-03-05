import { getDatabase } from '../db/connection';
import { PinMemoryInput, Memory } from '../types/memory';
import { logger } from '../utils/logger';

export function pinMemory(input: PinMemoryInput): { success: boolean; memory?: Memory; message: string } {
  const db = getDatabase();

  const existing = db.prepare('SELECT * FROM memories WHERE id = ? AND deleted_at IS NULL').get(input.id) as Memory | undefined;
  if (!existing) {
    return { success: false, message: 'Memory not found.' };
  }

  const pin = input.pin !== undefined ? (input.pin ? 1 : 0) : (existing.is_pinned ? 0 : 1); // toggle if not specified
  const importance = input.importance !== undefined ? Math.max(0, Math.min(1, input.importance)) : existing.importance;

  db.prepare(`
    UPDATE memories SET is_pinned = ?, importance = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(pin, importance, input.id);

  const updated = db.prepare('SELECT * FROM memories WHERE id = ?').get(input.id) as Memory;

  const action = pin ? 'pinned' : 'unpinned';
  logger.info(`Memory ${input.id} ${action}, importance=${importance}`);

  return {
    success: true,
    memory: updated,
    message: `Memory ${action}. Importance: ${importance.toFixed(2)}`,
  };
}

export function incrementAccessCount(memoryId: string): void {
  try {
    const db = getDatabase();
    db.prepare('UPDATE memories SET access_count = access_count + 1 WHERE id = ?').run(memoryId);
  } catch {
    // Silently fail — don't break retrieval operations
  }
}

export function recalculateImportance(memoryId: string): void {
  try {
    const db = getDatabase();
    const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(memoryId) as Memory | undefined;
    if (!memory) return;

    // Importance formula:
    // - Base: 0.5
    // - Pinned bonus: +0.3
    // - Access frequency: log(access_count+1) * 0.05 (capped at 0.15)
    // - Recency: up to +0.05 for memories created in last 24h
    let importance = 0.5;

    if (memory.is_pinned) importance += 0.3;

    const accessBonus = Math.min(0.15, Math.log(memory.access_count + 1) * 0.05);
    importance += accessBonus;

    const ageMs = Date.now() - new Date(memory.created_at).getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    if (ageMs < dayMs) importance += 0.05;

    importance = Math.min(1.0, importance);

    db.prepare('UPDATE memories SET importance = ? WHERE id = ?').run(importance, memoryId);
  } catch {
    // Silently fail
  }
}
