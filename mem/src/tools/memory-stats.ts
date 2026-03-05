import { getDatabase } from '../db/connection';
import { logger } from '../utils/logger';
import fs from 'fs';
import { getDbPath } from '../utils/config';

export interface MemoryStats {
  total_memories: number;
  active_memories: number;
  deleted_memories: number;
  hidden_memories: number;
  by_source: Record<string, number>;
  by_category: Record<string, number>;
  by_namespace: Record<string, number>;
  oldest_memory: string | null;
  newest_memory: string | null;
  expiring_soon: number;
  db_size_mb: number;
}

export function memoryStats(): MemoryStats {
  const db = getDatabase();

  logger.debug('Generating memory statistics');

  const total = (db.prepare('SELECT COUNT(*) as c FROM memories').get() as { c: number }).c;
  const active = (db.prepare('SELECT COUNT(*) as c FROM memories WHERE deleted_at IS NULL').get() as { c: number }).c;
  const deleted = (db.prepare('SELECT COUNT(*) as c FROM memories WHERE deleted_at IS NOT NULL').get() as { c: number }).c;
  const hidden = (db.prepare('SELECT COUNT(*) as c FROM memories WHERE is_visible = 0 AND deleted_at IS NULL').get() as { c: number }).c;

  const bySource: Record<string, number> = {};
  const sourceRows = db.prepare('SELECT source, COUNT(*) as c FROM memories WHERE deleted_at IS NULL GROUP BY source').all() as Array<{ source: string; c: number }>;
  for (const row of sourceRows) bySource[row.source] = row.c;

  const byCategory: Record<string, number> = {};
  const catRows = db.prepare('SELECT category, COUNT(*) as c FROM memories WHERE deleted_at IS NULL GROUP BY category').all() as Array<{ category: string; c: number }>;
  for (const row of catRows) byCategory[row.category] = row.c;

  const byNamespace: Record<string, number> = {};
  const nsRows = db.prepare('SELECT namespace, COUNT(*) as c FROM memories WHERE deleted_at IS NULL GROUP BY namespace').all() as Array<{ namespace: string; c: number }>;
  for (const row of nsRows) byNamespace[row.namespace] = row.c;

  const oldest = (db.prepare('SELECT MIN(created_at) as d FROM memories WHERE deleted_at IS NULL').get() as { d: string | null }).d;
  const newest = (db.prepare('SELECT MAX(created_at) as d FROM memories WHERE deleted_at IS NULL').get() as { d: string | null }).d;

  const expiringSoon = (db.prepare(
    "SELECT COUNT(*) as c FROM memories WHERE expires_at IS NOT NULL AND expires_at <= datetime('now', '+24 hours') AND deleted_at IS NULL"
  ).get() as { c: number }).c;

  let dbSizeMb = 0;
  try {
    const stats = fs.statSync(getDbPath());
    dbSizeMb = Math.round((stats.size / (1024 * 1024)) * 100) / 100;
  } catch {
    // ignore
  }

  const result: MemoryStats = {
    total_memories: total,
    active_memories: active,
    deleted_memories: deleted,
    hidden_memories: hidden,
    by_source: bySource,
    by_category: byCategory,
    by_namespace: byNamespace,
    oldest_memory: oldest,
    newest_memory: newest,
    expiring_soon: expiringSoon,
    db_size_mb: dbSizeMb,
  };

  logger.info(`Stats generated: ${active} active memories`);
  return result;
}
