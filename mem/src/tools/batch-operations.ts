import { getDatabase } from '../db/connection';
import { BatchOperationInput } from '../types/memory';
import { logAccess } from '../utils/access-log';
import { logger } from '../utils/logger';

export function batchOperations(input: BatchOperationInput): { success: boolean; affected: number; message: string } {
  const db = getDatabase();

  switch (input.action) {
    case 'delete': {
      let affected = 0;

      if (input.ids && input.ids.length > 0) {
        const placeholders = input.ids.map(() => '?').join(',');
        const result = db.prepare(
          `UPDATE memories SET deleted_at = datetime('now') WHERE id IN (${placeholders}) AND deleted_at IS NULL`
        ).run(...input.ids);
        affected = result.changes;
      } else {
        // Delete by filters
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (input.source) { conditions.push('source = ?'); params.push(input.source); }
        if (input.category) { conditions.push('category = ?'); params.push(input.category); }
        if (input.namespace) { conditions.push('namespace = ?'); params.push(input.namespace); }

        if (conditions.length === 1) {
          return { success: false, affected: 0, message: 'Specify ids, source, category, or namespace for batch delete.' };
        }

        const result = db.prepare(
          `UPDATE memories SET deleted_at = datetime('now') WHERE ${conditions.join(' AND ')}`
        ).run(...params);
        affected = result.changes;
      }

      logAccess('delete', { metadata: { batch: true, affected, action: 'batch_delete' } });
      logger.info(`Batch delete: ${affected} memories soft-deleted`);
      return { success: true, affected, message: `${affected} memories soft-deleted.` };
    }

    case 'update': {
      if (!input.updates) {
        return { success: false, affected: 0, message: 'No updates specified.' };
      }

      const setClauses: string[] = ["updated_at = datetime('now')"];
      const setParams: unknown[] = [];

      if (input.updates.category) { setClauses.push('category = ?'); setParams.push(input.updates.category); }
      if (input.updates.namespace) { setClauses.push('namespace = ?'); setParams.push(input.updates.namespace); }
      if (input.updates.tags !== undefined) { setClauses.push('tags = ?'); setParams.push(input.updates.tags); }

      let affected = 0;

      if (input.ids && input.ids.length > 0) {
        const placeholders = input.ids.map(() => '?').join(',');
        const result = db.prepare(
          `UPDATE memories SET ${setClauses.join(', ')} WHERE id IN (${placeholders}) AND deleted_at IS NULL`
        ).run(...setParams, ...input.ids);
        affected = result.changes;
      } else {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (input.source) { conditions.push('source = ?'); params.push(input.source); }
        if (input.category) { conditions.push('category = ?'); params.push(input.category); }
        if (input.namespace) { conditions.push('namespace = ?'); params.push(input.namespace); }

        if (conditions.length === 1) {
          return { success: false, affected: 0, message: 'Specify ids or filters for batch update.' };
        }

        const result = db.prepare(
          `UPDATE memories SET ${setClauses.join(', ')} WHERE ${conditions.join(' AND ')}`
        ).run(...setParams, ...params);
        affected = result.changes;
      }

      logAccess('update', { metadata: { batch: true, affected, action: 'batch_update' } });
      logger.info(`Batch update: ${affected} memories updated`);
      return { success: true, affected, message: `${affected} memories updated.` };
    }

    case 'tag': {
      if (!input.add_tags && !input.remove_tags) {
        return { success: false, affected: 0, message: 'Specify add_tags or remove_tags.' };
      }

      // Get target memories
      let memories: Array<{ id: string; tags: string }>;

      if (input.ids && input.ids.length > 0) {
        const placeholders = input.ids.map(() => '?').join(',');
        memories = db.prepare(
          `SELECT id, tags FROM memories WHERE id IN (${placeholders}) AND deleted_at IS NULL`
        ).all(...input.ids) as Array<{ id: string; tags: string }>;
      } else {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (input.source) { conditions.push('source = ?'); params.push(input.source); }
        if (input.category) { conditions.push('category = ?'); params.push(input.category); }
        if (input.namespace) { conditions.push('namespace = ?'); params.push(input.namespace); }

        if (conditions.length === 1) {
          return { success: false, affected: 0, message: 'Specify ids or filters for batch tag.' };
        }

        memories = db.prepare(
          `SELECT id, tags FROM memories WHERE ${conditions.join(' AND ')}`
        ).all(...params) as Array<{ id: string; tags: string }>;
      }

      const updateStmt = db.prepare("UPDATE memories SET tags = ?, updated_at = datetime('now') WHERE id = ?");

      let affected = 0;
      const transaction = db.transaction(() => {
        for (const mem of memories) {
          let tagSet = new Set(mem.tags.split(',').map(t => t.trim()).filter(Boolean));

          if (input.add_tags) {
            input.add_tags.split(',').map(t => t.trim()).filter(Boolean).forEach(t => tagSet.add(t));
          }

          if (input.remove_tags) {
            input.remove_tags.split(',').map(t => t.trim()).filter(Boolean).forEach(t => tagSet.delete(t));
          }

          const newTags = Array.from(tagSet).join(', ');
          updateStmt.run(newTags, mem.id);
          affected++;
        }
      });

      transaction();

      logAccess('update', { metadata: { batch: true, affected, action: 'batch_tag' } });
      logger.info(`Batch tag: ${affected} memories updated`);
      return { success: true, affected, message: `Tags updated on ${affected} memories.` };
    }

    default:
      return { success: false, affected: 0, message: `Unknown action: ${input.action}` };
  }
}
