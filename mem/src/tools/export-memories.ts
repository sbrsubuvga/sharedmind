import { getDatabase } from '../db/connection';
import { Memory } from '../types/memory';
import { toJSON, toCSV, toMarkdown } from '../utils/formatters';
import { logAccess } from '../utils/access-log';
import { logger } from '../utils/logger';

export interface ExportInput {
  format?: 'json' | 'markdown' | 'csv';
  source?: string;
  category?: string;
  namespace?: string;
}

export function exportMemories(input: ExportInput): { format: string; data: string; count: number } {
  const db = getDatabase();
  const format = input.format || 'json';

  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];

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

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const memories = db.prepare(`SELECT * FROM memories ${whereClause} ORDER BY created_at DESC`).all(...params) as Memory[];

  let data: string;
  switch (format) {
    case 'csv':
      data = toCSV(memories);
      break;
    case 'markdown':
      data = toMarkdown(memories);
      break;
    default:
      data = toJSON(memories);
  }

  logAccess('export', { metadata: { format, count: memories.length } });
  logger.info(`Exported ${memories.length} memories as ${format}`);

  return { format, data, count: memories.length };
}
