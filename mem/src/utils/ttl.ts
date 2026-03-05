import { getDatabase } from '../db/connection';
import { logger } from './logger';
import { getTtlCleanupInterval } from './config';

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

export function startTtlCleanup(): void {
  const interval = getTtlCleanupInterval();
  logger.info(`Starting TTL cleanup (interval: ${interval / 1000}s)`);

  // Run immediately on start
  cleanupExpired();

  cleanupTimer = setInterval(cleanupExpired, interval);
}

export function stopTtlCleanup(): void {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
    logger.info('TTL cleanup stopped.');
  }
}

function cleanupExpired(): void {
  try {
    const db = getDatabase();
    const result = db.prepare(
      "DELETE FROM memories WHERE expires_at IS NOT NULL AND expires_at <= datetime('now') AND is_pinned = 0"
    ).run();

    if (result.changes > 0) {
      logger.info(`TTL cleanup: removed ${result.changes} expired memories.`);
    }
  } catch (error) {
    logger.warn('TTL cleanup error:', error);
  }
}
