import { Request, Response, NextFunction } from 'express';
import { getApiToken, isEnterpriseEnabled } from '../utils/config';
import { verifyApiKey } from '../enterprise/api-keys';
import { getUserById } from '../enterprise/users';
import { logger } from '../utils/logger';

// Extend Express Request to include user context
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: string;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Static assets and dashboard don't require auth
  if (req.path.startsWith('/dashboard') || req.path === '/') {
    next();
    return;
  }

  const authHeader = req.headers.authorization;

  // Enterprise mode: API key auth
  if (isEnterpriseEnabled()) {
    // Stripe webhook endpoint bypasses auth (verified by signature)
    if (req.path === '/api/billing/webhook') {
      next();
      return;
    }

    // Public auth endpoints
    if (req.path === '/api/auth/register' || req.path === '/api/auth/login') {
      next();
      return;
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'API key required. Use: Bearer om_...' });
      return;
    }

    const apiKey = authHeader.slice(7);
    const result = verifyApiKey(apiKey);
    if (!result.valid || !result.userId) {
      res.status(403).json({ error: 'Invalid or revoked API key.' });
      return;
    }

    // Attach user context to request
    const user = getUserById(result.userId);
    if (!user || !user.is_active) {
      res.status(403).json({ error: 'User account is deactivated.' });
      return;
    }

    req.userId = result.userId;
    req.userRole = user.role;
    next();
    return;
  }

  // Simple token auth (non-enterprise mode)
  const token = getApiToken();
  if (!token) {
    next();
    return;
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header. Use: Bearer <token>' });
    return;
  }

  const provided = authHeader.slice(7);
  if (provided !== token) {
    res.status(403).json({ error: 'Invalid API token.' });
    return;
  }

  next();
}

export function adminOnly(req: Request, res: Response, next: NextFunction): void {
  if (!isEnterpriseEnabled()) {
    next();
    return;
  }

  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }

  next();
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  logger.error('HTTP error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
}
