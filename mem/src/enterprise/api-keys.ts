import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { ApiKey, CreateApiKeyInput } from '../types/enterprise';
import { logger } from '../utils/logger';

const API_KEY_PREFIX_LEN = 8;

function generateApiKey(): string {
  return 'om_' + crypto.randomBytes(32).toString('hex');
}

function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function createApiKey(input: CreateApiKeyInput): { key: string; apiKey: ApiKey } {
  const db = getDatabase();
  const id = uuidv4();
  const rawKey = generateApiKey();
  const keyPrefix = rawKey.slice(0, API_KEY_PREFIX_LEN);
  const keyHash = hashApiKey(rawKey);

  db.prepare(`
    INSERT INTO api_keys (id, user_id, key_prefix, key_hash, name)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, input.user_id, keyPrefix, keyHash, input.name || '');

  const apiKey = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(id) as ApiKey;

  logger.info(`API key created for user ${input.user_id}: ${keyPrefix}...`);

  // Return the raw key ONLY on creation — never stored or retrievable again
  return { key: rawKey, apiKey };
}

export function verifyApiKey(rawKey: string): { valid: boolean; userId?: string; keyId?: string } {
  const db = getDatabase();
  const keyHash = hashApiKey(rawKey);

  const apiKey = db.prepare(
    'SELECT * FROM api_keys WHERE key_hash = ? AND is_active = 1'
  ).get(keyHash) as ApiKey | undefined;

  if (!apiKey) {
    return { valid: false };
  }

  // Update last_used_at
  db.prepare("UPDATE api_keys SET last_used_at = datetime('now') WHERE id = ?").run(apiKey.id);

  return { valid: true, userId: apiKey.user_id, keyId: apiKey.id };
}

export function listApiKeys(userId: string): ApiKey[] {
  const db = getDatabase();
  return db.prepare(
    'SELECT * FROM api_keys WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC'
  ).all(userId) as ApiKey[];
}

export function revokeApiKey(keyId: string, userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare(
    'UPDATE api_keys SET is_active = 0 WHERE id = ? AND user_id = ?'
  ).run(keyId, userId);
  return result.changes > 0;
}

export function revokeAllApiKeys(userId: string): number {
  const db = getDatabase();
  const result = db.prepare(
    'UPDATE api_keys SET is_active = 0 WHERE user_id = ?'
  ).run(userId);
  return result.changes;
}
