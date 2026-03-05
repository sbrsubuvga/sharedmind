import { getDatabase } from '../db/connection';
import { Memory, SearchMemoryInput } from '../types/memory';
import { logger } from '../utils/logger';

export function searchMemory(input: SearchMemoryInput): Memory[] {
  const db = getDatabase();
  const limit = Math.min(100, Math.max(1, input.limit || 10));

  logger.debug(`Searching memories: query="${input.query}", source=${input.source || 'all'}`);

  let sql = `
    SELECT m.*
    FROM memories m
    JOIN memories_fts fts ON m.rowid = fts.rowid
    WHERE memories_fts MATCH ?
    AND m.deleted_at IS NULL
    AND m.is_visible = 1
  `;
  const params: unknown[] = [input.query];

  if (input.source) {
    sql += ' AND m.source = ?';
    params.push(input.source);
  }

  sql += ' ORDER BY rank LIMIT ?';
  params.push(limit);

  const results = db.prepare(sql).all(...params) as Memory[];

  logger.info(`Search found ${results.length} results for query: "${input.query}"`);
  return results;
}
