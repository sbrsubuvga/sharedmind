import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { User, RegisterInput, LoginInput, PlanTier } from '../types/enterprise';
import { logger } from '../utils/logger';

const SALT_LENGTH = 32;
const KEY_LENGTH = 64;
const ITERATIONS = 100000;
const DIGEST = 'sha512';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(SALT_LENGTH).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hash] = storedHash.split(':');
  const candidate = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(candidate, 'hex'));
}

export function registerUser(input: RegisterInput): { success: boolean; user?: Omit<User, 'password_hash'>; message: string } {
  const db = getDatabase();

  // Check if email already exists
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
  if (existing) {
    return { success: false, message: 'Email already registered.' };
  }

  const id = uuidv4();
  const passwordHash = hashPassword(input.password);

  db.prepare(`
    INSERT INTO users (id, email, name, password_hash)
    VALUES (?, ?, ?, ?)
  `).run(id, input.email, input.name, passwordHash);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
  const { password_hash: _, ...safeUser } = user;

  logger.info(`User registered: ${input.email}`);
  return { success: true, user: safeUser, message: 'User registered successfully.' };
}

export function loginUser(input: LoginInput): { success: boolean; user?: Omit<User, 'password_hash'>; message: string } {
  const db = getDatabase();

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1').get(input.email) as User | undefined;
  if (!user) {
    return { success: false, message: 'Invalid email or password.' };
  }

  if (!verifyPassword(input.password, user.password_hash)) {
    return { success: false, message: 'Invalid email or password.' };
  }

  const { password_hash: _, ...safeUser } = user;
  logger.info(`User logged in: ${input.email}`);
  return { success: true, user: safeUser, message: 'Login successful.' };
}

export function getUserById(id: string): User | null {
  const db = getDatabase();
  const user = db.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1').get(id) as User | undefined;
  return user || null;
}

export function getUserByEmail(email: string): User | null {
  const db = getDatabase();
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1').get(email) as User | undefined;
  return user || null;
}

export function listUsers(page: number = 1, limit: number = 20): { users: Omit<User, 'password_hash'>[]; total: number } {
  const db = getDatabase();
  const offset = (page - 1) * limit;

  const total = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset) as User[];

  const safeUsers = users.map(({ password_hash: _, ...rest }) => rest);
  return { users: safeUsers, total };
}

export function updateUserPlan(userId: string, plan: PlanTier, retrievalLimit: number): boolean {
  const db = getDatabase();
  const result = db.prepare(`
    UPDATE users SET plan_tier = ?, retrieval_limit = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(plan, retrievalLimit, userId);
  return result.changes > 0;
}

export function resetRetrievalCount(userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare(`
    UPDATE users SET retrieval_count = 0, billing_cycle_start = datetime('now'), updated_at = datetime('now')
    WHERE id = ?
  `).run(userId);
  return result.changes > 0;
}

export function incrementRetrieval(userId: string): { allowed: boolean; count: number; limit: number } {
  const db = getDatabase();
  const user = db.prepare('SELECT retrieval_count, retrieval_limit, plan_tier FROM users WHERE id = ?').get(userId) as Pick<User, 'retrieval_count' | 'retrieval_limit' | 'plan_tier'> | undefined;

  if (!user) {
    return { allowed: false, count: 0, limit: 0 };
  }

  // Unlimited for enterprise
  if (user.retrieval_limit === -1) {
    db.prepare('UPDATE users SET retrieval_count = retrieval_count + 1 WHERE id = ?').run(userId);
    return { allowed: true, count: user.retrieval_count + 1, limit: -1 };
  }

  if (user.retrieval_count >= user.retrieval_limit) {
    return { allowed: false, count: user.retrieval_count, limit: user.retrieval_limit };
  }

  db.prepare('UPDATE users SET retrieval_count = retrieval_count + 1 WHERE id = ?').run(userId);
  return { allowed: true, count: user.retrieval_count + 1, limit: user.retrieval_limit };
}

export function deactivateUser(userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare("UPDATE users SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(userId);
  return result.changes > 0;
}
