import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { env } from '../config/env';
import { appCheck, auth } from '../lib/firebase';

declare module 'express-serve-static-core' {
  interface Request {
    user?: DecodedIdToken;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    req.user = await auth.verifyIdToken(token, true);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  next();
}

export async function requireAppCheck(req: Request, res: Response, next: NextFunction) {
  if (!env.requireAppCheck) return next();
  const token = req.header('x-firebase-appcheck');
  if (!token) return res.status(401).json({ error: 'Missing App Check token' });
  try {
    await appCheck.verifyToken(token);
  } catch {
    return res.status(401).json({ error: 'Invalid App Check token' });
  }
  next();
}

export function requireVerified(req: Request, res: Response, next: NextFunction) {
  const u = req.user;
  if (!u?.email_verified || u['verified'] !== true || typeof u['schoolId'] !== 'string') {
    return res.status(403).json({ error: 'School email verification required' });
  }
  next();
}

export function uidOf(req: Request): string {
  return req.user!.uid;
}

export function schoolOf(req: Request): string {
  return req.user!['schoolId'] as string;
}
