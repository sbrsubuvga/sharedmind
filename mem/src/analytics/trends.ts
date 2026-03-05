import { getDatabase } from '../db/connection';
import { AnalyticsTrend } from '../types/memory';

export function getUsageTrends(days: number = 30): AnalyticsTrend[] {
  const db = getDatabase();
  return db.prepare(`
    SELECT date(created_at) as date, action, COUNT(*) as count
    FROM access_logs
    WHERE created_at >= datetime('now', '-' || ? || ' days')
    GROUP BY date(created_at), action
    ORDER BY date ASC
  `).all(days) as AnalyticsTrend[];
}

export function getDailyMemoryCreation(days: number = 30): AnalyticsTrend[] {
  const db = getDatabase();
  return db.prepare(`
    SELECT date(created_at) as date, COUNT(*) as count
    FROM memories
    WHERE created_at >= datetime('now', '-' || ? || ' days')
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).all(days) as AnalyticsTrend[];
}

export function getPopularQueries(limit: number = 20): Array<{ query: string; count: number }> {
  const db = getDatabase();
  return db.prepare(`
    SELECT query, COUNT(*) as count
    FROM access_logs
    WHERE action = 'search' AND query != ''
    GROUP BY query
    ORDER BY count DESC
    LIMIT ?
  `).all(limit) as Array<{ query: string; count: number }>;
}

export function getAgentActivity(): Array<{ agent_name: string; action_count: number; last_active: string }> {
  const db = getDatabase();
  return db.prepare(`
    SELECT agent_name, COUNT(*) as action_count, MAX(created_at) as last_active
    FROM access_logs
    WHERE agent_name != ''
    GROUP BY agent_name
    ORDER BY action_count DESC
  `).all() as Array<{ agent_name: string; action_count: number; last_active: string }>;
}

export function getSourceActivity(): Array<{ source: string; memory_count: number; avg_importance: number }> {
  const db = getDatabase();
  return db.prepare(`
    SELECT source, COUNT(*) as memory_count, AVG(importance) as avg_importance
    FROM memories
    WHERE deleted_at IS NULL
    GROUP BY source
    ORDER BY memory_count DESC
  `).all() as Array<{ source: string; memory_count: number; avg_importance: number }>;
}

export function getMemoryLifecycle(): {
  created_today: number;
  updated_today: number;
  deleted_today: number;
  active_total: number;
  avg_version: number;
  avg_importance: number;
  pinned_count: number;
  most_accessed: Array<{ id: string; content: string; access_count: number }>;
} {
  const db = getDatabase();

  const created = (db.prepare("SELECT COUNT(*) as count FROM memories WHERE date(created_at) = date('now')").get() as { count: number }).count;
  const updated = (db.prepare("SELECT COUNT(*) as count FROM memories WHERE date(updated_at) = date('now') AND version > 1").get() as { count: number }).count;
  const deleted = (db.prepare("SELECT COUNT(*) as count FROM memories WHERE date(deleted_at) = date('now')").get() as { count: number }).count;
  const active = (db.prepare('SELECT COUNT(*) as count FROM memories WHERE deleted_at IS NULL').get() as { count: number }).count;
  const avgVersion = (db.prepare('SELECT AVG(version) as avg FROM memories WHERE deleted_at IS NULL').get() as { avg: number | null })?.avg || 1;
  const avgImportance = (db.prepare('SELECT AVG(importance) as avg FROM memories WHERE deleted_at IS NULL').get() as { avg: number | null })?.avg || 0.5;
  const pinned = (db.prepare('SELECT COUNT(*) as count FROM memories WHERE is_pinned = 1 AND deleted_at IS NULL').get() as { count: number }).count;

  const mostAccessed = db.prepare(`
    SELECT id, content, access_count FROM memories
    WHERE deleted_at IS NULL AND access_count > 0
    ORDER BY access_count DESC
    LIMIT 10
  `).all() as Array<{ id: string; content: string; access_count: number }>;

  return {
    created_today: created,
    updated_today: updated,
    deleted_today: deleted,
    active_total: active,
    avg_version: Math.round(avgVersion * 100) / 100,
    avg_importance: Math.round(avgImportance * 100) / 100,
    pinned_count: pinned,
    most_accessed: mostAccessed.map(m => ({
      id: m.id,
      content: m.content.length > 100 ? m.content.slice(0, 100) + '...' : m.content,
      access_count: m.access_count,
    })),
  };
}
