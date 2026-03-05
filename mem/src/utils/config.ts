import path from 'path';
import os from 'os';
import fs from 'fs';

export function getDbPath(): string {
  const envPath = process.env.OPENMEMORY_DB_PATH;
  if (envPath) {
    const dir = path.dirname(envPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return envPath;
  }

  const defaultDir = path.join(os.homedir(), '.openmemory');
  if (!fs.existsSync(defaultDir)) {
    fs.mkdirSync(defaultDir, { recursive: true });
  }
  return path.join(defaultDir, 'openmemory.db');
}

export function getHttpPort(): number {
  return parseInt(process.env.OPENMEMORY_HTTP_PORT || '3838', 10);
}

export function isHttpEnabled(): boolean {
  return process.env.OPENMEMORY_HTTP_ENABLED !== 'false';
}

export function getApiToken(): string | null {
  return process.env.OPENMEMORY_API_TOKEN || null;
}

export function isNetworkMode(): boolean {
  return process.env.OPENMEMORY_NETWORK === 'true';
}

export function getTtlCleanupInterval(): number {
  // Cleanup interval in ms (default: 15 minutes)
  return parseInt(process.env.OPENMEMORY_TTL_INTERVAL || '900000', 10);
}

export function isEnterpriseEnabled(): boolean {
  return process.env.OPENMEMORY_ENTERPRISE === 'true';
}

export function getJwtSecret(): string {
  return process.env.OPENMEMORY_JWT_SECRET || 'openmemory-default-secret-change-me';
}

export function getStripeSecretKey(): string | null {
  return process.env.STRIPE_SECRET_KEY || null;
}

export function getStripeWebhookSecret(): string | null {
  return process.env.STRIPE_WEBHOOK_SECRET || null;
}

export function getRateLimit(): number {
  return parseInt(process.env.OPENMEMORY_RATE_LIMIT || '100', 10);
}

export function getBackupInterval(): number {
  // Default: 24 hours in ms. Set to 0 to disable auto-backup.
  return parseInt(process.env.OPENMEMORY_BACKUP_INTERVAL || '86400000', 10);
}
