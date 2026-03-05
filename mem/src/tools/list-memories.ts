import { getDatabase } from '../db/connection';
import { Memory, ListMemoriesInput, PaginatedResult } from '../types/memory';
import { logger } from '../utils/logger';

export function listMemories(input: ListMemoriesInput): PaginatedResult<Memory> {
  const db = getDatabase();
  const page = Math.max(1, input.page || 1);
  const limit = Math.min(100, Math.max(1, input.limit || 20));
  const offset = (page - 1) * limit;

  logger.debug(`Listing memories: page=${page}, limit=${limit}, source=${input.source || 'all'}`);

  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];

  if (!input.include_hidden) {
    conditions.push('is_visible = 1');
  }

  if (input.source) {
    conditions.push('source = ?');
    params.push(input.source);
  }

  if (input.category) {
    conditions.push('category = ?');
    params.push(input.category);
  }

  if (input.namespace) {
    conditions.push('namespace = ?');
    params.push(input.namespace);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*) as total FROM memories ${whereClause}`;
  const querySql = `SELECT * FROM memories ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`;

  const totalResult = db.prepare(countSql).get(...params) as { total: number };
  const memories = db.prepare(querySql).all(...params, limit, offset) as Memory[];

  logger.info(`Listed ${memories.length} memories (total: ${totalResult.total})`);

  return {
    data: memories,
    total: totalResult.total,
    page,
    limit,
  };
}
