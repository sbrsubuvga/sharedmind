import path from 'path';
import fs from 'fs';
import os from 'os';

describe('list_memories', () => {
  let testDbPath: string;
  let getDatabase: any;
  let closeDatabase: any;
  let saveMemory: any;
  let listMemories: any;

  beforeEach(() => {
    testDbPath = path.join(os.tmpdir(), `openmemory-test-list-${Date.now()}.db`);
    jest.resetModules();
    process.env.OPENMEMORY_DB_PATH = testDbPath;
    ({ getDatabase, closeDatabase } = require('../../src/db/connection'));
    ({ saveMemory } = require('../../src/tools/save-memory'));
    ({ listMemories } = require('../../src/tools/list-memories'));
    getDatabase(testDbPath);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    delete process.env.OPENMEMORY_DB_PATH;
  });

  test('should return empty list when no memories exist', () => {
    const result = listMemories({});

    expect(result.data).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.page).toBe(1);
  });

  test('should list all memories with pagination', async () => {
    for (let i = 0; i < 5; i++) {
      await saveMemory({ content: `Memory ${i}`, source: 'claude' });
    }

    const result = listMemories({ page: 1, limit: 3 });

    expect(result.data.length).toBe(3);
    expect(result.total).toBe(5);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(3);
  });

  test('should filter by source', async () => {
    await saveMemory({ content: 'Claude memory', source: 'claude' });
    await saveMemory({ content: 'ChatGPT memory', source: 'chatgpt' });

    const result = listMemories({ source: 'claude' });

    expect(result.data.length).toBe(1);
    expect(result.data[0].source).toBe('claude');
    expect(result.total).toBe(1);
  });

  test('should filter by category', async () => {
    await saveMemory({ content: 'I prefer tabs', source: 'claude', category: 'user_preference' });
    await saveMemory({ content: 'Bug in auth', source: 'claude', category: 'troubleshooting' });

    const result = listMemories({ category: 'user_preference' });

    expect(result.data.length).toBe(1);
    expect(result.data[0].category).toBe('user_preference');
  });

  test('should filter by namespace', async () => {
    await saveMemory({ content: 'Global memory', source: 'claude', namespace: 'default' });
    await saveMemory({ content: 'Project memory', source: 'claude', namespace: 'project:myapp' });

    const result = listMemories({ namespace: 'project:myapp' });

    expect(result.data.length).toBe(1);
    expect(result.data[0].namespace).toBe('project:myapp');
  });

  test('should exclude soft-deleted memories', async () => {
    const { deleteMemory } = require('../../src/tools/delete-memory');
    const saved = await saveMemory({ content: 'Will be deleted', source: 'claude' });
    deleteMemory({ id: saved.memory.id });

    const result = listMemories({});

    expect(result.data.length).toBe(0);
  });
});
