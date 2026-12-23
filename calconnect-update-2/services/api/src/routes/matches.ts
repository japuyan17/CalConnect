import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/firebase';
import { requireAuth, requireVerified, schoolOf, uidOf } from '../middleware/auth';
import { HttpError, parse, wrap } from '../middleware/http';
import { rankCandidates, type Candidate, type Questionnaire } from '../services/matching';

export const matchesRouter = Router();
matchesRouter.use(requireAuth, requireVerified);

matchesRouter.post(
  '/matches',
  wrap(async (req, res) => {
    const { subjectId, limit } = parse(
      z.object({ subjectId: z.string().min(1).max(80), limit: z.number().int().min(1).max(30).default(10) }),
      req.body,
    );
    const uid = uidOf(req);
    const me = (await db.collection('users').doc(uid).get()).data();
    if (!me?.['questionnaire']) throw new HttpError(400, 'Complete onboarding first');

    const snap = await db
      .collection('profiles')
      .where('schoolId', '==', schoolOf(req))
      .where('status', '==', 'active')
      .where('subjects', 'array-contains', subjectId)
      .limit(200)
      .get();

    const profiles = snap.docs.filter((d) => d.id !== uid);
    const byId = new Map(profiles.map((d) => [d.id, d.data()]));
    const candidates: Candidate[] = profiles.map((d) => ({
      id: d.id,
      questionnaire: (d.get('questionnaire') as Questionnaire | null) ?? null,
      availability: (d.get('availability') as string[]) ?? [],
      ratingAvg: d.get('ratingAvg') ?? 0,
      ratingCount: d.get('ratingCount') ?? 0,
      sessionsCompleted: d.get('sessionsCompleted') ?? 0,
    }));

    const ranked = await rankCandidates(
      { questionnaire: me['questionnaire'], availability: me['availability'] ?? [] },
      candidates,
      limit,
    );

    res.json({
      matches: ranked.map((r) => {
        const p = byId.get(r.id)!;
        const mine = new Set<string>(me['availability'] ?? []);
        return {
          tutorId: r.id,
          displayName: p['displayName'],
          bio: p['bio'],
          ratingAvg: p['ratingAvg'],
          ratingCount: p['ratingCount'],
          sessionsCompleted: p['sessionsCompleted'],
          sharedSlots: ((p['availability'] as string[]) ?? []).filter((s) => mine.has(s)),
          score: r.score,
          breakdown: r.breakdown,
        };
      }),
    });
  }),
);
