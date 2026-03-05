import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { logger } from './logger';

export type LogAction = 'create' | 'retrieve' | 'search' | 'update' | 'delete' | 'export' | 'import';

export interface AccessLogEntry {
  id: string;
  memory_id: string | null;
  action: LogAction;
  agent_name: string;
  query: string;
  metadata: string;
  created_at: string;
}

export function logAccess(
  action: LogAction,
  opts: { memoryId?: string; agentName?: string; query?: string; metadata?: Record<string, unknown> } = {}
): void {
  try {
    const db = getDatabase();
    const id = uuidv4();

    db.prepare(`
      INSERT INTO access_logs (id, memory_id, action, agent_name, query, metadata)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      id,
      opts.memoryId || null,
      action,
      opts.agentName || '',
      opts.query || '',
      JSON.stringify(opts.metadata || {})
    );
  } catch (error) {
    logger.warn('Failed to log access:', error);
  }
}

export interface ListLogsInput {
  action?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  page?: number;
}

export function listAccessLogs(input: ListLogsInput): { data: AccessLogEntry[]; total: number } {
  const db = getDatabase();
  const limit = Math.min(100, Math.max(1, input.limit || 50));
  const page = Math.max(1, input.page || 1);
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (input.action) {
    conditions.push('action = ?');
    params.push(input.action);
  }

  if (input.start_date) {
    conditions.push('created_at >= ?');
    params.push(input.start_date);
  }

  if (input.end_date) {
    conditions.push('created_at <= ?');
    params.push(input.end_date);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total = (db.prepare(`SELECT COUNT(*) as total FROM access_logs ${whereClause}`).get(...params) as { total: number }).total;
  const data = db.prepare(`SELECT * FROM access_logs ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as AccessLogEntry[];

  return { data, total };
}
