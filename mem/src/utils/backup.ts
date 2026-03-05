import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { getDbPath } from './config';
import { BackupInfo } from '../types/memory';
import { logger } from './logger';

function getBackupDir(): string {
  const dbDir = path.dirname(getDbPath());
  const backupDir = path.join(dbDir, 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  return backupDir;
}

export function backupDatabase(): BackupInfo {
  const db = getDatabase();
  const dbPath = getDbPath();
  const backupDir = getBackupDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `openmemory-backup-${timestamp}.db`;
  const backupPath = path.join(backupDir, filename);

  // Use SQLite backup API
  db.backup(backupPath).then(() => {
    logger.info(`Backup completed: ${filename}`);
  }).catch(() => {
    // Fallback: direct file copy
    fs.copyFileSync(dbPath, backupPath);
  });

  // Synchronous fallback if backup API not available
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(dbPath, backupPath);
  }

  const stats = fs.statSync(backupPath);
  const memoryCount = (db.prepare('SELECT COUNT(*) as count FROM memories WHERE deleted_at IS NULL').get() as { count: number }).count;

  const id = uuidv4();
  db.prepare('INSERT INTO backup_history (id, filename, size_bytes, memory_count) VALUES (?, ?, ?, ?)').run(
    id, filename, stats.size, memoryCount
  );

  logger.info(`Database backup created: ${filename} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);

  return {
    id,
    filename,
    size_bytes: stats.size,
    memory_count: memoryCount,
    created_at: new Date().toISOString(),
  };
}

export function listBackups(): BackupInfo[] {
  const db = getDatabase();
  return db.prepare('SELECT * FROM backup_history ORDER BY created_at DESC').all() as BackupInfo[];
}

export function restoreDatabase(filename: string): { success: boolean; message: string } {
  const backupDir = getBackupDir();
  const backupPath = path.join(backupDir, filename);

  if (!fs.existsSync(backupPath)) {
    return { success: false, message: `Backup file not found: ${filename}` };
  }

  // Verify the filename doesn't contain path traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return { success: false, message: 'Invalid filename.' };
  }

  const dbPath = getDbPath();

  // Create a safety backup before restoring
  const safetyBackup = dbPath + '.pre-restore';
  fs.copyFileSync(dbPath, safetyBackup);

  try {
    fs.copyFileSync(backupPath, dbPath);
    logger.info(`Database restored from: ${filename}. Safety backup at: ${safetyBackup}`);
    return { success: true, message: `Database restored from ${filename}. Restart server to apply changes.` };
  } catch (error) {
    // Restore safety backup on failure
    fs.copyFileSync(safetyBackup, dbPath);
    return { success: false, message: `Restore failed: ${error}. Original database preserved.` };
  }
}

let backupTimer: ReturnType<typeof setInterval> | null = null;

export function startAutoBackup(): void {
  const interval = parseInt(process.env.OPENMEMORY_BACKUP_INTERVAL || '86400000', 10); // default: 24h
  if (interval <= 0) return;

  logger.info(`Auto-backup enabled (interval: ${interval / 3600000}h)`);
  backupTimer = setInterval(() => {
    try {
      backupDatabase();
    } catch (error) {
      logger.warn('Auto-backup failed:', error);
    }
  }, interval);
}

export function stopAutoBackup(): void {
  if (backupTimer) {
    clearInterval(backupTimer);
    backupTimer = null;
  }
}
