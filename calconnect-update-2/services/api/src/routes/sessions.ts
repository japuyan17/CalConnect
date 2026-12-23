import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { db } from '../lib/firebase';
import { isFutureDate, isValidSlot, slotMatchesDate } from '../lib/slots';
import { requireAuth, requireVerified, schoolOf, uidOf } from '../middleware/auth';
import { HttpError, parse, wrap } from '../middleware/http';

export const sessionsRouter = Router();
sessionsRouter.use(requireAuth, requireVerified);

const createSchema = z.object({
  tutorId: z.string().min(1),
  subjectId: z.string().min(1),
  slot: z.string().refine(isValidSlot),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mode: z.enum(['online', 'in_person']),
  note: z.string().trim().max(500).default(''),
});

sessionsRouter.post(
  '/sessions',
  wrap(async (req, res) => {
    const body = parse(createSchema, req.body);
    const uid = uidOf(req);
    if (body.tutorId === uid) throw new HttpError(400, 'You cannot book yourself');
    if (!slotMatchesDate(body.slot, body.date) || !isFutureDate(body.date)) {
      throw new HttpError(400, 'Date must be a future date matching the chosen slot');
    }

    const [tutor, student] = await Promise.all([
      db.collection('profiles').doc(body.tutorId).get(),
      db.collection('users').doc(uid).get(),
    ]);
    if (
      !tutor.exists ||
      tutor.get('status') !== 'active' ||
      tutor.get('schoolId') !== schoolOf(req) ||
      !(tutor.get('subjects') as string[]).includes(body.subjectId)
    ) {
      throw new HttpError(404, 'Tutor not available for that subject');
    }
    if (!(tutor.get('availability') as string[]).includes(body.slot)) {
      throw new HttpError(400, 'Tutor is not available in that slot');
    }

    const open = await db
      .collection('sessions')
      .where('participants', 'array-contains', uid)
      .where('status', '==', 'requested')
      .limit(20)
      .get();
    if (open.size >= 10) throw new HttpError(429, 'Too many pending requests');

    const ref = await db.collection('sessions').add({
      studentId: uid,
      tutorId: body.tutorId,
      participants: [uid, body.tutorId],
      schoolId: schoolOf(req),
      subjectId: body.subjectId,
      slot: body.slot,
      date: body.date,
      mode: body.mode,
      note: body.note,
      status: 'requested',
      studentName: student.get('displayName'),
      tutorName: tutor.get('displayName'),
      reviewed: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    res.status(201).json({ id: ref.id });
  }),
);

sessionsRouter.post(
  '/sessions/:id/review',
  wrap(async (req, res) => {
    const body = parse(
      z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(500).default('') }),
      req.body,
    );
    const uid = uidOf(req);
    const ref = db.collection('sessions').doc(String(req.params['id']));

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const s = snap.data();
      if (!s || s['studentId'] !== uid) throw new HttpError(404, 'Session not found');
      if (s['status'] !== 'completed') throw new HttpError(409, 'Session is not completed');
      if (s['reviewed']) throw new HttpError(409, 'Already reviewed');

      const profRef = db.collection('profiles').doc(s['tutorId']);
      const prof = await tx.get(profRef);
      const count = (prof.get('ratingCount') as number) ?? 0;
      const avg = (prof.get('ratingAvg') as number) ?? 0;
      const newCount = count + 1;
      const newAvg = (avg * count + body.rating) / newCount;

      tx.set(db.collection('reviews').doc(ref.id), {
        sessionId: ref.id,
        tutorId: s['tutorId'],
        studentId: uid,
        rating: body.rating,
        comment: body.comment,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.update(ref, { reviewed: true });
      tx.update(profRef, {
        ratingAvg: Math.round(newAvg * 100) / 100,
        ratingCount: newCount,
        ...(newCount >= 5 && newAvg < 3 ? { status: 'under_review' } : {}),
      });
    });
    res.json({ ok: true });
  }),
);

const transitions: Record<string, { from: string[]; by: 'tutor' | 'student' | 'either' }> = {
  accept: { from: ['requested'], by: 'tutor' },
  decline: { from: ['requested'], by: 'tutor' },
  cancel: { from: ['requested', 'accepted'], by: 'either' },
  complete: { from: ['accepted'], by: 'tutor' },
};
const nextStatus: Record<string, string> = {
  accept: 'accepted',
  decline: 'declined',
  cancel: 'cancelled',
  complete: 'completed',
};

sessionsRouter.post(
  '/sessions/:id/:action',
  wrap(async (req, res) => {
    const action = String(req.params['action']);
    const rule = transitions[action];
    if (!rule) throw new HttpError(404, 'Unknown action');
    const uid = uidOf(req);
    const ref = db.collection('sessions').doc(String(req.params['id']));

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const s = snap.data();
      if (!s || !(s['participants'] as string[]).includes(uid)) throw new HttpError(404, 'Session not found');
      const isTutor = s['tutorId'] === uid;
      if (rule.by === 'tutor' && !isTutor) throw new HttpError(403, 'Only the tutor can do that');
      if (!rule.from.includes(s['status'])) throw new HttpError(409, `Cannot ${action} a ${s['status']} session`);
      tx.update(ref, { status: nextStatus[action], updatedAt: FieldValue.serverTimestamp() });
      if (action === 'complete') {
        tx.update(db.collection('profiles').doc(s['tutorId']), { sessionsCompleted: FieldValue.increment(1) });
      }
    });
    res.json({ status: nextStatus[action] });
  }),
);
