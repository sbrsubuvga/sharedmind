import path from 'path';
import fs from 'fs';
import os from 'os';

describe('save_memory', () => {
  let testDbPath: string;
  let getDatabase: any;
  let closeDatabase: any;
  let saveMemory: any;

  beforeEach(() => {
    testDbPath = path.join(os.tmpdir(), `openmemory-test-save-${Date.now()}.db`);
    jest.resetModules();
    process.env.OPENMEMORY_DB_PATH = testDbPath;
    ({ getDatabase, closeDatabase } = require('../../src/db/connection'));
    ({ saveMemory } = require('../../src/tools/save-memory'));
    getDatabase(testDbPath);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    delete process.env.OPENMEMORY_DB_PATH;
  });

  test('should save a memory with required fields', async () => {
    const result = await saveMemory({ content: 'Test memory', source: 'claude' });

    expect(result.action).toBe('created');
    expect(result.memory.id).toBeDefined();
    expect(result.memory.content).toBe('Test memory');
    expect(result.memory.source).toBe('claude');
    expect(result.memory.tags).toBe('');
    expect(result.memory.metadata).toBe('{}');
    expect(result.memory.category).toBe('general');
    expect(result.memory.namespace).toBe('default');
    expect(result.memory.created_at).toBeDefined();
  });

  test('should save a memory with tags, metadata, and category', async () => {
    const result = await saveMemory({
      content: 'User prefers dark mode',
      source: 'chatgpt',
      tags: 'preference,ui',
      metadata: JSON.stringify({ confidence: 0.9 }),
      category: 'user_preference',
      namespace: 'project:myapp',
    });

    expect(result.memory.content).toBe('User prefers dark mode');
    expect(result.memory.source).toBe('chatgpt');
    expect(result.memory.tags).toBe('preference,ui');
    expect(result.memory.category).toBe('user_preference');
    expect(result.memory.namespace).toBe('project:myapp');
    expect(JSON.parse(result.memory.metadata)).toEqual({ confidence: 0.9 });
  });

  test('should generate unique IDs for each memory', async () => {
    const r1 = await saveMemory({ content: 'Memory 1', source: 'claude' });
    const r2 = await saveMemory({ content: 'Memory 2', source: 'claude' });

    expect(r1.memory.id).not.toBe(r2.memory.id);
  });

  test('should detect duplicate memories', async () => {
    await saveMemory({ content: 'Exact same content here', source: 'claude' });
    const r2 = await saveMemory({ content: 'Exact same content here', source: 'chatgpt' });

    expect(r2.action).toBe('duplicate_found');
  });

  test('should generate embedding on save', async () => {
    const result = await saveMemory({ content: 'Test with embedding', source: 'claude' });

    expect(result.memory.embedding).not.toBeNull();
  });
});
