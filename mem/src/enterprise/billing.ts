import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { Subscription, PlanTier, PLAN_LIMITS } from '../types/enterprise';
import { updateUserPlan, resetRetrievalCount } from './users';
import { logger } from '../utils/logger';

export function createSubscription(
  userId: string,
  plan: PlanTier,
  stripeSubscriptionId: string = '',
  stripeCustomerId: string = ''
): Subscription {
  const db = getDatabase();
  const id = uuidv4();

  db.prepare(`
    INSERT INTO subscriptions (id, user_id, stripe_subscription_id, stripe_customer_id, plan, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `).run(id, userId, stripeSubscriptionId, stripeCustomerId, plan);

  // Update user plan
  const limits = PLAN_LIMITS[plan];
  updateUserPlan(userId, plan, limits.retrievals);
  resetRetrievalCount(userId);

  logger.info(`Subscription created: user=${userId}, plan=${plan}`);
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id) as Subscription;
}

export function getActiveSubscription(userId: string): Subscription | null {
  const db = getDatabase();
  const sub = db.prepare(
    "SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1"
  ).get(userId) as Subscription | undefined;
  return sub || null;
}

export function cancelSubscription(userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare(
    "UPDATE subscriptions SET status = 'canceled' WHERE user_id = ? AND status = 'active'"
  ).run(userId);

  if (result.changes > 0) {
    // Downgrade to free plan
    const freeLimits = PLAN_LIMITS.free;
    updateUserPlan(userId, 'free', freeLimits.retrievals);
    logger.info(`Subscription canceled for user ${userId}`);
    return true;
  }
  return false;
}

export function updateSubscriptionStatus(
  stripeSubscriptionId: string,
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
): boolean {
  const db = getDatabase();
  const result = db.prepare(
    'UPDATE subscriptions SET status = ? WHERE stripe_subscription_id = ?'
  ).run(status, stripeSubscriptionId);

  if (result.changes > 0 && status === 'canceled') {
    const sub = db.prepare(
      'SELECT user_id FROM subscriptions WHERE stripe_subscription_id = ?'
    ).get(stripeSubscriptionId) as { user_id: string } | undefined;

    if (sub) {
      const freeLimits = PLAN_LIMITS.free;
      updateUserPlan(sub.user_id, 'free', freeLimits.retrievals);
    }
  }

  return result.changes > 0;
}

export function handleStripeWebhook(eventType: string, data: Record<string, unknown>): { handled: boolean; message: string } {
  switch (eventType) {
    case 'customer.subscription.created': {
      const subData = data as { id: string; customer: string; metadata?: { user_id?: string }; items?: { data?: Array<{ price?: { lookup_key?: string } }> } };
      const userId = subData.metadata?.user_id || '';
      const plan = (subData.items?.data?.[0]?.price?.lookup_key as PlanTier) || 'pro';
      if (userId) {
        createSubscription(userId, plan, subData.id as string, subData.customer as string);
      }
      return { handled: true, message: 'Subscription created.' };
    }

    case 'customer.subscription.updated': {
      const subData = data as { id: string; status: string };
      updateSubscriptionStatus(
        subData.id,
        subData.status as 'active' | 'canceled' | 'past_due' | 'trialing'
      );
      return { handled: true, message: 'Subscription updated.' };
    }

    case 'customer.subscription.deleted': {
      const subData = data as { id: string };
      updateSubscriptionStatus(subData.id, 'canceled');
      return { handled: true, message: 'Subscription canceled.' };
    }

    case 'invoice.payment_failed': {
      const invoiceData = data as { subscription: string };
      if (invoiceData.subscription) {
        updateSubscriptionStatus(invoiceData.subscription, 'past_due');
      }
      return { handled: true, message: 'Subscription marked past_due.' };
    }

    default:
      return { handled: false, message: `Unhandled event type: ${eventType}` };
  }
}

export function getSubscriptionStats(): {
  total: number;
  byPlan: Record<string, number>;
  byStatus: Record<string, number>;
} {
  const db = getDatabase();

  const total = (db.prepare('SELECT COUNT(*) as count FROM subscriptions').get() as { count: number }).count;

  const byPlan: Record<string, number> = {};
  const planRows = db.prepare('SELECT plan, COUNT(*) as count FROM subscriptions GROUP BY plan').all() as Array<{ plan: string; count: number }>;
  for (const row of planRows) {
    byPlan[row.plan] = row.count;
  }

  const byStatus: Record<string, number> = {};
  const statusRows = db.prepare('SELECT status, COUNT(*) as count FROM subscriptions GROUP BY status').all() as Array<{ status: string; count: number }>;
  for (const row of statusRows) {
    byStatus[row.status] = row.count;
  }

  return { total, byPlan, byStatus };
}
