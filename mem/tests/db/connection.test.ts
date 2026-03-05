import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import os from 'os';

describe('Database Connection', () => {
  let testDbPath: string;

  beforeEach(() => {
    testDbPath = path.join(os.tmpdir(), `openmemory-test-${Date.now()}.db`);
    process.env.OPENMEMORY_DB_PATH = testDbPath;
    // Clear module cache so getDatabase picks up the new env
    jest.resetModules();
  });

  afterEach(() => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    delete process.env.OPENMEMORY_DB_PATH;
  });

  test('should create database file and initialize schema', () => {
    const { getDatabase, closeDatabase } = require('../../src/db/connection');
    const db = getDatabase(testDbPath);

    expect(db).toBeDefined();
    expect(fs.existsSync(testDbPath)).toBe(true);

    // Check memories table exists
    const table = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='memories'"
    ).get();
    expect(table).toBeDefined();

    // Check FTS5 table exists
    const fts = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='memories_fts'"
    ).get();
    expect(fts).toBeDefined();

    closeDatabase();
  });

  test('should return same instance on multiple calls', () => {
    const { getDatabase, closeDatabase } = require('../../src/db/connection');
    const db1 = getDatabase(testDbPath);
    const db2 = getDatabase(testDbPath);

    expect(db1).toBe(db2);

    closeDatabase();
  });
});
