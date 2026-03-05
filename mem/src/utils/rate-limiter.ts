import { Request, Response, NextFunction } from 'express';
import { logger } from './logger';

interface TokenBucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, TokenBucket>();

const DEFAULT_RATE = 100; // requests per minute
const PLAN_RATES: Record<string, number> = {
  free: 60,
  pro: 300,
  team: 1000,
  enterprise: -1, // unlimited
};

function getRateLimit(): number {
  const envRate = process.env.OPENMEMORY_RATE_LIMIT;
  return envRate ? parseInt(envRate, 10) : DEFAULT_RATE;
}

function getTokens(key: string, maxTokens: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  let bucket = buckets.get(key);

  if (!bucket) {
    bucket = { tokens: maxTokens, lastRefill: now };
    buckets.set(key, bucket);
  }

  // Refill tokens based on elapsed time (1 token per 60000/maxTokens ms)
  const elapsed = now - bucket.lastRefill;
  const refillRate = 60000 / maxTokens; // ms per token
  const tokensToAdd = Math.floor(elapsed / refillRate);

  if (tokensToAdd > 0) {
    bucket.tokens = Math.min(maxTokens, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }

  if (bucket.tokens > 0) {
    bucket.tokens--;
    return { allowed: true, remaining: bucket.tokens };
  }

  return { allowed: false, remaining: 0 };
}

export function rateLimiterMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Skip rate limiting for health checks and static assets
  if (req.path === '/health' || req.path.startsWith('/dashboard') || req.path === '/') {
    next();
    return;
  }

  // Determine rate limit based on user plan or default
  let maxTokens = getRateLimit();
  let key = req.ip || 'unknown';

  if (req.userId) {
    key = `user:${req.userId}`;
    // Check if user has a plan-based rate
    const planTier = req.userRole === 'admin' ? 'enterprise' : 'free';
    const planRate = PLAN_RATES[planTier];
    if (planRate === -1) {
      next();
      return;
    }
    if (planRate) maxTokens = planRate;
  }

  const result = getTokens(key, maxTokens);

  res.setHeader('X-RateLimit-Limit', String(maxTokens));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));

  if (!result.allowed) {
    logger.warn(`Rate limit exceeded for ${key}`);
    res.status(429).json({
      error: 'Too many requests. Please try again later.',
      retry_after_seconds: Math.ceil(60000 / maxTokens / 1000),
    });
    return;
  }

  next();
}

// Cleanup old buckets periodically (every 10 minutes)
setInterval(() => {
  const now = Date.now();
  const staleThreshold = 5 * 60 * 1000; // 5 minutes
  for (const [key, bucket] of buckets) {
    if (now - bucket.lastRefill > staleThreshold) {
      buckets.delete(key);
    }
  }
}, 10 * 60 * 1000);
