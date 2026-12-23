import { Router } from 'express';
import { db } from '../lib/firebase';
import { requireAuth, requireVerified, schoolOf } from '../middleware/auth';
import { wrap } from '../middleware/http';

export const subjectsRouter = Router();
subjectsRouter.use(requireAuth, requireVerified);

subjectsRouter.get(
  '/subjects',
  wrap(async (req, res) => {
    const snap = await db.collection('subjects').where('schoolIds', 'array-contains-any', [schoolOf(req), '*']).get();
    res.json(
      snap.docs.map((d) => {
        const s = d.data();
        const courses = (s['courses'] as Record<string, string[]>) ?? {};
        return {
          id: d.id,
          name: s['name'],
          description: s['description'],
          courses: courses[schoolOf(req)] ?? [],
          testLength: s['testLength'],
          timeLimitMin: s['timeLimitMin'],
        };
      }),
    );
  }),
);
