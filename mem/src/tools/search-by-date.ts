import { getDatabase } from '../db/connection';
import { Memory, SearchByDateInput } from '../types/memory';
import { logger } from '../utils/logger';

export function searchByDate(input: SearchByDateInput): Memory[] {
  const db = getDatabase();
  const limit = Math.min(100, Math.max(1, input.limit || 20));

  logger.debug(`Searching by date: ${input.start_date} to ${input.end_date}, source=${input.source || 'all'}`);

  let sql = 'SELECT * FROM memories WHERE created_at >= ? AND created_at <= ? AND deleted_at IS NULL AND is_visible = 1';
  const params: unknown[] = [input.start_date, input.end_date];

  if (input.source) {
    sql += ' AND source = ?';
    params.push(input.source);
  }

  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);

  const results = db.prepare(sql).all(...params) as Memory[];

  logger.info(`Date search found ${results.length} results from ${input.start_date} to ${input.end_date}`);
  return results;
}
