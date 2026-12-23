import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { auth, db } from '../lib/firebase';
import { matchSchool } from '../lib/schools';
import type { School } from '../lib/types';
import { HttpError, wrap } from '../middleware/http';
import { requireAuth } from '../middleware/auth';

export const authRouter = Router();

authRouter.get(
  '/schools',
  wrap(async (_req, res) => {
    const snap = await db.collection('schools').get();
    res.json(
      snap.docs.map((d) => {
        const s = d.data() as School;
        return { id: d.id, name: s.name, status: s.status, emailDomains: s.emailDomains };
      }),
    );
  }),
);

authRouter.post(
  '/auth/complete-verification',
  requireAuth,
  wrap(async (req, res) => {
    const { uid, email } = req.user!;
    const record = await auth.getUser(uid);
    if (!record.email || !record.emailVerified || record.email !== email) {
      throw new HttpError(403, 'Verify your school email first');
    }

    const snap = await db.collection('schools').get();
    const schools = Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as School]));
    const match = matchSchool(record.email, schools);
    if (!match) throw new HttpError(403, 'That email domain is not a supported school');
    if (match.school.status !== 'active') {
      throw new HttpError(403, `${match.school.name} is on the waitlist and not open yet`);
    }

    const userRef = db.collection('users').doc(uid);
    const existing = await userRef.get();
    if (!existing.exists) {
      await userRef.set({
        email: record.email,
        schoolId: match.id,
        displayName: '',
        bio: '',
        wantsToTutor: false,
        questionnaire: null,
        availability: [],
        status: 'active',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else if (existing.get('status') === 'suspended') {
      throw new HttpError(403, 'Account suspended');
    }

    await auth.setCustomUserClaims(uid, { verified: true, schoolId: match.id });
    res.json({ schoolId: match.id, schoolName: match.school.name, refreshToken: true });
  }),
);
