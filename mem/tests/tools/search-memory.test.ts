import path from 'path';
import fs from 'fs';
import os from 'os';

describe('search_memory', () => {
  let testDbPath: string;
  let getDatabase: any;
  let closeDatabase: any;
  let saveMemory: any;
  let searchMemory: any;

  beforeEach(() => {
    testDbPath = path.join(os.tmpdir(), `openmemory-test-search-${Date.now()}.db`);
    jest.resetModules();
    process.env.OPENMEMORY_DB_PATH = testDbPath;
    ({ getDatabase, closeDatabase } = require('../../src/db/connection'));
    ({ saveMemory } = require('../../src/tools/save-memory'));
    ({ searchMemory } = require('../../src/tools/search-memory'));
    getDatabase(testDbPath);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    delete process.env.OPENMEMORY_DB_PATH;
  });

  test('should find memories by content text', async () => {
    await saveMemory({ content: 'User prefers TypeScript for backend', source: 'claude' });
    await saveMemory({ content: 'Project uses React for frontend', source: 'claude' });
    await saveMemory({ content: 'Database is PostgreSQL', source: 'chatgpt' });

    const results = searchMemory({ query: 'TypeScript' });

    expect(results.length).toBe(1);
    expect(results[0].content).toContain('TypeScript');
  });

  test('should filter search results by source', async () => {
    await saveMemory({ content: 'Loves dark mode', source: 'claude' });
    await saveMemory({ content: 'Loves dark theme in editor', source: 'chatgpt' });

    const results = searchMemory({ query: 'dark', source: 'claude' });

    expect(results.length).toBe(1);
    expect(results[0].source).toBe('claude');
  });

  test('should return empty array when nothing matches', async () => {
    await saveMemory({ content: 'Something unrelated', source: 'claude' });

    const results = searchMemory({ query: 'xyznonexistent' });

    expect(results).toEqual([]);
  });

  test('should exclude soft-deleted memories from search', async () => {
    const { deleteMemory } = require('../../src/tools/delete-memory');
    const saved = await saveMemory({ content: 'Searchable content here', source: 'claude' });
    deleteMemory({ id: saved.memory.id });

    const results = searchMemory({ query: 'Searchable' });

    expect(results.length).toBe(0);
  });
});
