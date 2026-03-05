import Database from 'better-sqlite3';
import { logger } from '../utils/logger';

export function runMigrations(db: Database.Database): void {
  // Create migrations tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at DATETIME DEFAULT (datetime('now'))
    );
  `);

  const currentVersion = (
    db.prepare('SELECT MAX(version) as version FROM schema_version').get() as { version: number | null }
  )?.version || 0;

  logger.info(`Current schema version: ${currentVersion}`);

  const migrations: Array<{ version: number; description: string; sql: string }> = [
    {
      version: 1,
      description: 'Add category and namespace columns',
      sql: `
        ALTER TABLE memories ADD COLUMN category TEXT DEFAULT 'general';
        ALTER TABLE memories ADD COLUMN namespace TEXT DEFAULT 'default';
      `,
    },
    {
      version: 2,
      description: 'Add embedding, visibility, and version columns',
      sql: `
        ALTER TABLE memories ADD COLUMN embedding BLOB DEFAULT NULL;
        ALTER TABLE memories ADD COLUMN is_visible INTEGER DEFAULT 1;
        ALTER TABLE memories ADD COLUMN version INTEGER DEFAULT 1;
      `,
    },
    {
      version: 3,
      description: 'Add soft delete and expiry columns',
      sql: `
        ALTER TABLE memories ADD COLUMN deleted_at DATETIME DEFAULT NULL;
        ALTER TABLE memories ADD COLUMN expires_at DATETIME DEFAULT NULL;
      `,
    },
    {
      version: 4,
      description: 'Create memory_relations table',
      sql: `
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
      `,
    },
    {
      version: 5,
      description: 'Create access_logs table',
      sql: `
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
      `,
    },
    {
      version: 6,
      description: 'Create users and api_keys tables',
      sql: `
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
      `,
    },
    {
      version: 7,
      description: 'Create teams, subscriptions, and webhooks tables',
      sql: `
        CREATE TABLE IF NOT EXISTS teams (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          created_at DATETIME DEFAULT (datetime('now')),
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS team_members (
          id TEXT PRIMARY KEY,
          team_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          role TEXT DEFAULT 'member',
          created_at DATETIME DEFAULT (datetime('now')),
          FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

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
      `,
    },
    {
      version: 8,
      description: 'Add indexes for memory filtering performance',
      sql: `
        CREATE INDEX IF NOT EXISTS idx_memories_namespace ON memories(namespace);
        CREATE INDEX IF NOT EXISTS idx_memories_category ON memories(category);
        CREATE INDEX IF NOT EXISTS idx_memories_source ON memories(source);
      `,
    },
    {
      version: 9,
      description: 'Add importance, pinned, and access_count columns',
      sql: `
        ALTER TABLE memories ADD COLUMN importance REAL DEFAULT 0.5;
        ALTER TABLE memories ADD COLUMN is_pinned INTEGER DEFAULT 0;
        ALTER TABLE memories ADD COLUMN access_count INTEGER DEFAULT 0;
      `,
    },
    {
      version: 10,
      description: 'Create backup_history table',
      sql: `
        CREATE TABLE IF NOT EXISTS backup_history (
          id TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          size_bytes INTEGER,
          memory_count INTEGER,
          created_at DATETIME DEFAULT (datetime('now'))
        );
      `,
    },
    {
      version: 11,
      description: 'Add importance and pinned indexes',
      sql: `
        CREATE INDEX IF NOT EXISTS idx_memories_importance ON memories(importance);
        CREATE INDEX IF NOT EXISTS idx_memories_pinned ON memories(is_pinned);
      `,
    },
  ];

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      logger.info(`Applying migration v${migration.version}: ${migration.description}`);
      try {
        db.exec(migration.sql);
        db.prepare('INSERT INTO schema_version (version) VALUES (?)').run(migration.version);
        logger.info(`Migration v${migration.version} applied successfully.`);
      } catch (error: unknown) {
        // Skip "duplicate column" errors from ALTER TABLE on existing schemas
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('duplicate column')) {
          logger.info(`Migration v${migration.version} skipped (columns already exist).`);
          db.prepare('INSERT INTO schema_version (version) VALUES (?)').run(migration.version);
        } else {
          throw error;
        }
      }
    }
  }
}
