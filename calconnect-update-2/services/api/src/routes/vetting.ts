import { Router } from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { buildAttempt, gradeAttempt } from '../lib/grading';
import { db } from '../lib/firebase';
import type { AttemptItem, Question } from '../lib/types';
import { requireAuth, requireVerified, schoolOf, uidOf } from '../middleware/auth';
import { HttpError, parse, wrap } from '../middleware/http';

export const vettingRouter = Router();
vettingRouter.use(requireAuth, requireVerified);

const PASS_THRESHOLD = 0.8;
const COOLDOWN_MS = 72 * 3600 * 1000;
const GRACE_MS = 30 * 1000;
const QUAL_VALID_MS = 365 * 24 * 3600 * 1000;

async function loadQuestions(subjectId: string, ids?: string[]): Promise<Question[]> {
  const col = db.collection('subjects').doc(subjectId).collection('questions');
  const docs = ids ? await db.getAll(...ids.map((id) => col.doc(id))) : (await col.get()).docs;
  return docs
    .filter((d) => d.exists)
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
}

vettingRouter.get(
  '/vetting/status',
  wrap(async (req, res) => {
    const uid = uidOf(req);
    const [quals, attempts] = await Promise.all([
      db.collection('qualifications').where('uid', '==', uid).get(),
      db.collection('attempts').where('uid', '==', uid).where('status', 'in', ['failed', 'expired']).get(),
    ]);
    const cooldowns: Record<string, number> = {};
    attempts.docs.forEach((d) => {
      const at = (d.get('submittedAt') as Timestamp | undefined)?.toMillis() ?? 0;
      const until = at + COOLDOWN_MS;
      const sid = d.get('subjectId') as string;
      if (until > Date.now() && until > (cooldowns[sid] ?? 0)) cooldowns[sid] = until;
    });
    res.json({ qualifications: quals.docs.map((d) => d.data()), cooldowns });
  }),
);

vettingRouter.post(
  '/vetting/start',
  wrap(async (req, res) => {
    const { subjectId } = parse(z.object({ subjectId: z.string().min(1).max(80) }), req.body);
    const uid = uidOf(req);

    const subjectSnap = await db.collection('subjects').doc(subjectId).get();
    const subject = subjectSnap.data();
    if (!subject || !(subject['schoolIds'] as string[]).some((s) => s === schoolOf(req) || s === '*')) {
      throw new HttpError(404, 'Unknown subject');
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.get('displayName')) throw new HttpError(400, 'Complete your profile before applying to tutor');

    const qual = await db.collection('qualifications').doc(`${uid}_${subjectId}`).get();
    if (qual.exists && (qual.get('expiresAt') as Timestamp).toMillis() > Date.now()) {
      throw new HttpError(409, 'You are already qualified for this subject');
    }

    const recent = await db
      .collection('attempts')
      .where('uid', '==', uid)
      .where('subjectId', '==', subjectId)
      .orderBy('startedAt', 'desc')
      .limit(1)
      .get();
    const last = recent.docs[0]?.data();
    if (last) {
      const expiresMs = (last['expiresAt'] as Timestamp).toMillis();
      if (last['status'] === 'open' && expiresMs + GRACE_MS > Date.now()) {
        throw new HttpError(409, 'You already have an open attempt for this subject');
      }
      const base = last['status'] === 'open' ? expiresMs : ((last['submittedAt'] as Timestamp | undefined)?.toMillis() ?? expiresMs);
      if (last['status'] !== 'passed' && base + COOLDOWN_MS > Date.now()) {
        throw new HttpError(429, 'Retake cooldown active');
      }
    }

    const length = subject['testLength'] as number;
    const questions = await loadQuestions(subjectId);
    let items: AttemptItem[];
    try {
      items = buildAttempt(questions, length);
    } catch (e) {
      console.error(e);
      throw new HttpError(503, 'This subject does not have enough questions yet');
    }

    const timeLimitMin = subject['timeLimitMin'] as number;
    const now = Date.now();
    const ref = await db.collection('attempts').add({
      uid,
      subjectId,
      items,
      status: 'open',
      startedAt: Timestamp.fromMillis(now),
      expiresAt: Timestamp.fromMillis(now + timeLimitMin * 60 * 1000),
    });

    const byId = new Map(questions.map((q) => [q.id, q]));
    res.json({
      attemptId: ref.id,
      expiresAt: now + timeLimitMin * 60 * 1000,
      questions: items.map((it) => {
        const q = byId.get(it.qid)!;
        return { prompt: q.prompt, choices: it.order.map((i) => q.choices[i]) };
      }),
    });
  }),
);

vettingRouter.post(
  '/vetting/submit',
  wrap(async (req, res) => {
    const body = parse(
      z.object({ attemptId: z.string().min(1), answers: z.array(z.number().int().min(0).max(9).nullable()).max(100) }),
      req.body,
    );
    const uid = uidOf(req);
    const ref = db.collection('attempts').doc(body.attemptId);

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const a = snap.data();
      if (!a || a['uid'] !== uid) throw new HttpError(404, 'Attempt not found');
      if (a['status'] !== 'open') throw new HttpError(409, 'Attempt already submitted');
      const items = a['items'] as AttemptItem[];
      if (body.answers.length !== items.length) throw new HttpError(400, 'Wrong number of answers');

      const late = Date.now() > (a['expiresAt'] as Timestamp).toMillis() + GRACE_MS;
      const questions = await loadQuestions(a['subjectId'], items.map((i) => i.qid));
      const graded = gradeAttempt(items, new Map(questions.map((q) => [q.id, q])), body.answers);
      const passed = !late && graded.score >= PASS_THRESHOLD;
      tx.update(ref, {
        status: late ? 'expired' : passed ? 'passed' : 'failed',
        score: graded.score,
        submittedAt: FieldValue.serverTimestamp(),
      });
      return { ...graded, passed, late, subjectId: a['subjectId'] as string };
    });

    if (result.passed) await grantQualification(uid, schoolOf(req), result.subjectId, result.score);
    res.json({
      passed: result.passed,
      late: result.late,
      score: Math.round(result.score * 100),
      correct: result.correct,
      total: result.total,
      threshold: PASS_THRESHOLD * 100,
    });
  }),
);

async function grantQualification(uid: string, schoolId: string, subjectId: string, score: number) {
  const now = Date.now();
  await db
    .collection('qualifications')
    .doc(`${uid}_${subjectId}`)
    .set({
      uid,
      subjectId,
      score,
      status: 'active',
      passedAt: Timestamp.fromMillis(now),
      expiresAt: Timestamp.fromMillis(now + QUAL_VALID_MS),
    });

  const user = (await db.collection('users').doc(uid).get()).data()!;
  const profRef = db.collection('profiles').doc(uid);
  const prof = await profRef.get();
  if (prof.exists) {
    await profRef.update({ subjects: FieldValue.arrayUnion(subjectId), updatedAt: FieldValue.serverTimestamp() });
  } else {
    await profRef.set({
      uid,
      schoolId,
      displayName: user['displayName'],
      bio: user['bio'],
      questionnaire: user['questionnaire'],
      availability: user['availability'],
      subjects: [subjectId],
      ratingAvg: 0,
      ratingCount: 0,
      sessionsCompleted: 0,
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}
