import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { db } from '../lib/firebase';
import { requireAuth, requireVerified, uidOf } from '../middleware/auth';
import { parse, wrap } from '../middleware/http';

export const reportsRouter = Router();
reportsRouter.use(requireAuth, requireVerified);

reportsRouter.post(
  '/reports',
  wrap(async (req, res) => {
    const body = parse(
      z.object({
        targetUid: z.string().min(1),
        sessionId: z.string().optional(),
        reason: z.enum(['harassment', 'unqualified', 'no_show', 'impersonation', 'other']),
        details: z.string().trim().max(1000).default(''),
      }),
      req.body,
    );
    await db.collection('reports').add({
      ...body,
      reporterUid: uidOf(req),
      status: 'open',
      createdAt: FieldValue.serverTimestamp(),
    });
    res.status(201).json({ ok: true });
  }),
);
