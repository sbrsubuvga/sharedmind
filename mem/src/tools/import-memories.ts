import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { generateEmbedding, embeddingToBuffer } from '../embeddings/engine';
import { logAccess } from '../utils/access-log';
import { logger } from '../utils/logger';

export interface ImportInput {
  data: string;
  source?: string;
}

interface ImportedMemory {
  content: string;
  source?: string;
  tags?: string;
  metadata?: string;
  category?: string;
  namespace?: string;
}

export async function importMemories(input: ImportInput): Promise<{ imported: number; skipped: number; errors: string[] }> {
  const db = getDatabase();
  const overrideSource = input.source;

  let memories: ImportedMemory[];
  try {
    memories = JSON.parse(input.data);
    if (!Array.isArray(memories)) {
      return { imported: 0, skipped: 0, errors: ['Input data must be a JSON array of memory objects.'] };
    }
  } catch {
    return { imported: 0, skipped: 0, errors: ['Invalid JSON input.'] };
  }

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  const stmt = db.prepare(`
    INSERT INTO memories (id, content, source, tags, metadata, category, namespace, embedding)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let i = 0; i < memories.length; i++) {
    const m = memories[i];

    if (!m.content) {
      errors.push(`Entry ${i}: missing required field "content"`);
      skipped++;
      continue;
    }

    const id = uuidv4();
    const source = overrideSource || m.source || 'import';
    const tags = m.tags || '';
    const metadata = m.metadata || '{}';
    const category = m.category || 'general';
    const namespace = m.namespace || 'default';

    let embeddingBuffer: Buffer | null = null;
    try {
      const embedding = await generateEmbedding(m.content);
      embeddingBuffer = embeddingToBuffer(embedding);
    } catch {
      // Skip embedding on failure
    }

    try {
      stmt.run(id, m.content, source, tags, metadata, category, namespace, embeddingBuffer);
      imported++;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      errors.push(`Entry ${i}: ${msg}`);
      skipped++;
    }
  }

  logAccess('import', { metadata: { imported, skipped } });
  logger.info(`Import complete: ${imported} imported, ${skipped} skipped`);

  return { imported, skipped, errors };
}
