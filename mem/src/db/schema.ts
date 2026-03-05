import Database from 'better-sqlite3';
import { logger } from '../utils/logger';

export function initializeSchema(db: Database.Database): void {
  logger.info('Initializing database schema...');

  db.exec(`
    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      source TEXT NOT NULL,
      tags TEXT DEFAULT '',
      metadata TEXT DEFAULT '{}',
      category TEXT DEFAULT 'general',
      namespace TEXT DEFAULT 'default',
      embedding BLOB DEFAULT NULL,
      is_visible INTEGER DEFAULT 1,
      version INTEGER DEFAULT 1,
      importance REAL DEFAULT 0.5,
      is_pinned INTEGER DEFAULT 0,
      access_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now')),
      updated_at DATETIME DEFAULT (datetime('now')),
      deleted_at DATETIME DEFAULT NULL,
      expires_at DATETIME DEFAULT NULL
    );
  `);

  // Memory relations table for deduplication tracking
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory_relations (
      id TEXT PRIMARY KEY,
      memory_id TEXT NOT NULL,
      related_memory_id TEXT NOT NULL,
      relation_type TEXT DEFAULT 'similar',
      similarity_score REAL,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (memory_id) REFERENCES memories(id) ON DELETE CASCADE,
      FOREIGN KEY (related_memory_id) REFERENCES memories(id) ON DELETE CASCADE
    );
  `);

  // Access logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS access_logs (
      id TEXT PRIMARY KEY,
      memory_id TEXT,
      action TEXT NOT NULL,
      agent_name TEXT DEFAULT '',
      query TEXT DEFAULT '',
      metadata TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_access_logs_action ON access_logs(action);
  `);

  // Enterprise: Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      plan_tier TEXT DEFAULT 'free',
      retrieval_count INTEGER DEFAULT 0,
      retrieval_limit INTEGER DEFAULT 100,
      billing_cycle_start DATETIME DEFAULT (datetime('now')),
      role TEXT DEFAULT 'user',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (datetime('now')),
      updated_at DATETIME DEFAULT (datetime('now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  // Enterprise: API Keys table
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      key_prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      name TEXT DEFAULT '',
      last_used_at DATETIME DEFAULT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);
  `);

  // Enterprise: Teams table
  db.exec(`
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Enterprise: Team Members table
  db.exec(`
    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT DEFAULT 'member',
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Enterprise: Subscriptions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      stripe_subscription_id TEXT DEFAULT '',
      stripe_customer_id TEXT DEFAULT '',
      plan TEXT DEFAULT 'free',
      status TEXT DEFAULT 'active',
      current_period_start DATETIME DEFAULT (datetime('now')),
      current_period_end DATETIME DEFAULT (datetime('now', '+30 days')),
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Enterprise: Webhooks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      url TEXT NOT NULL,
      events TEXT DEFAULT 'create,update,delete',
      secret TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Backup history table
  db.exec(`
    CREATE TABLE IF NOT EXISTS backup_history (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      size_bytes INTEGER,
      memory_count INTEGER,
      created_at DATETIME DEFAULT (datetime('now'))
    );
  `);

  // Indexes for performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_memories_namespace ON memories(namespace);
    CREATE INDEX IF NOT EXISTS idx_memories_category ON memories(category);
    CREATE INDEX IF NOT EXISTS idx_memories_importance ON memories(importance);
    CREATE INDEX IF NOT EXISTS idx_memories_pinned ON memories(is_pinned);
  `);

  // Check if FTS5 table exists
  const ftsExists = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='memories_fts'"
  ).get();

  if (!ftsExists) {
    db.exec(`
      CREATE VIRTUAL TABLE memories_fts USING fts5(
        content,
        source,
        tags,
        content=memories,
        content_rowid=rowid
      );
    `);

    // Triggers to keep FTS5 in sync
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
        INSERT INTO memories_fts(rowid, content, source, tags)
        VALUES (new.rowid, new.content, new.source, new.tags);
      END;
    `);

    db.exec(`
      CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, source, tags)
        VALUES ('delete', old.rowid, old.content, old.source, old.tags);
      END;
    `);

    db.exec(`
      CREATE TRIGGER IF NOT EXISTS memories_au AFTER UPDATE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, source, tags)
        VALUES ('delete', old.rowid, old.content, old.source, old.tags);
        INSERT INTO memories_fts(rowid, content, source, tags)
        VALUES (new.rowid, new.content, new.source, new.tags);
      END;
    `);
  }

  logger.info('Database schema initialized successfully.');
}
