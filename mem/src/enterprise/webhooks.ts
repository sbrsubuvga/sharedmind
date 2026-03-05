import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { Webhook, CreateWebhookInput } from '../types/enterprise';
import { logger } from '../utils/logger';

function generateWebhookSecret(): string {
  return 'whsec_' + crypto.randomBytes(24).toString('hex');
}

export function createWebhook(input: CreateWebhookInput): Webhook {
  const db = getDatabase();
  const id = uuidv4();
  const secret = generateWebhookSecret();

  db.prepare(`
    INSERT INTO webhooks (id, user_id, url, events, secret)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, input.user_id, input.url, input.events || 'create,update,delete', secret);

  logger.info(`Webhook created for user ${input.user_id}: ${input.url}`);
  return db.prepare('SELECT * FROM webhooks WHERE id = ?').get(id) as Webhook;
}

export function listWebhooks(userId: string): Webhook[] {
  const db = getDatabase();
  return db.prepare(
    'SELECT * FROM webhooks WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC'
  ).all(userId) as Webhook[];
}

export function deleteWebhook(webhookId: string, userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare(
    'UPDATE webhooks SET is_active = 0 WHERE id = ? AND user_id = ?'
  ).run(webhookId, userId);
  return result.changes > 0;
}

export function getActiveWebhooks(userId: string, event: string): Webhook[] {
  const db = getDatabase();
  const webhooks = db.prepare(
    'SELECT * FROM webhooks WHERE user_id = ? AND is_active = 1'
  ).all(userId) as Webhook[];

  // Filter by event type
  return webhooks.filter(wh => {
    const events = wh.events.split(',').map(e => e.trim());
    return events.includes(event);
  });
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export async function fireWebhooks(userId: string, event: string, data: Record<string, unknown>): Promise<void> {
  const webhooks = getActiveWebhooks(userId, event);

  for (const webhook of webhooks) {
    const payload = JSON.stringify({
      event,
      data,
      timestamp: new Date().toISOString(),
      webhook_id: webhook.id,
    });

    const signature = signPayload(payload, webhook.secret);

    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-OpenMemory-Signature': signature,
          'X-OpenMemory-Event': event,
        },
        body: payload,
        signal: AbortSignal.timeout(10000), // 10s timeout
      });

      if (!response.ok) {
        logger.warn(`Webhook delivery failed for ${webhook.url}: ${response.status}`);
      }
    } catch (error) {
      logger.warn(`Webhook delivery error for ${webhook.url}: ${error}`);
    }
  }
}
