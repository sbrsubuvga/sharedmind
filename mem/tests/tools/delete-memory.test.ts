import path from 'path';
import fs from 'fs';
import os from 'os';

describe('delete_memory', () => {
  let testDbPath: string;
  let getDatabase: any;
  let closeDatabase: any;
  let saveMemory: any;
  let deleteMemory: any;

  beforeEach(() => {
    testDbPath = path.join(os.tmpdir(), `openmemory-test-delete-${Date.now()}.db`);
    jest.resetModules();
    process.env.OPENMEMORY_DB_PATH = testDbPath;
    ({ getDatabase, closeDatabase } = require('../../src/db/connection'));
    ({ saveMemory } = require('../../src/tools/save-memory'));
    ({ deleteMemory } = require('../../src/tools/delete-memory'));
    getDatabase(testDbPath);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    delete process.env.OPENMEMORY_DB_PATH;
  });

  test('should soft-delete an existing memory', async () => {
    const saved = await saveMemory({ content: 'To be deleted', source: 'claude' });
    const result = deleteMemory({ id: saved.memory.id });

    expect(result.success).toBe(true);
    expect(result.message).toContain('deleted');
    expect(result.message).toContain('recoverable');
  });

  test('should permanently delete when permanent=true', async () => {
    const saved = await saveMemory({ content: 'To be permanently deleted', source: 'claude' });
    const result = deleteMemory({ id: saved.memory.id, permanent: true });

    expect(result.success).toBe(true);
    expect(result.message).toContain('permanently deleted');
  });

  test('should return error for non-existent memory', () => {
    const result = deleteMemory({ id: 'non-existent-id' });

    expect(result.success).toBe(false);
    expect(result.message).toContain('not found');
  });

  test('should not allow double soft-delete', async () => {
    const saved = await saveMemory({ content: 'Delete me', source: 'claude' });
    deleteMemory({ id: saved.memory.id });
    const result = deleteMemory({ id: saved.memory.id });

    expect(result.success).toBe(false);
    expect(result.message).toContain('already deleted');
  });
});
