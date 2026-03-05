import Database from 'better-sqlite3';
import { getDbPath } from '../utils/config';
import { initializeSchema } from './schema';
import { runMigrations } from './migrations';
import { logger } from '../utils/logger';

let db: Database.Database | null = null;

export function getDatabase(dbPath?: string): Database.Database {
  if (db) return db;

  const resolvedPath = dbPath || getDbPath();
  logger.info(`Opening database at: ${resolvedPath}`);

  db = new Database(resolvedPath);

  // Enable WAL mode for better concurrent read performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initializeSchema(db);
  runMigrations(db);

  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed.');
  }
}
