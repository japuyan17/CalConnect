import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { auth, db } from '../lib/firebase';
import { profileSchema } from '../lib/profile';
import { requireAuth, requireVerified, schoolOf, uidOf } from '../middleware/auth';
import { HttpError, parse, wrap } from '../middleware/http';

export const meRouter = Router();
meRouter.use(requireAuth, requireVerified);

meRouter.get(
  '/me',
  wrap(async (req, res) => {
    const snap = await db.collection('users').doc(uidOf(req)).get();
    if (!snap.exists) throw new HttpError(404, 'No profile');
    const quals = await db.collection('qualifications').where('uid', '==', uidOf(req)).get();
    res.json({ id: snap.id, ...snap.data(), qualifications: quals.docs.map((d) => d.data()) });
  }),
);

meRouter.put(
  '/me',
  wrap(async (req, res) => {
    const uid = uidOf(req);
    const body = parse(profileSchema, req.body);
    const userRef = db.collection('users').doc(uid);
    await userRef.update({ ...body, updatedAt: FieldValue.serverTimestamp() });
    await syncTutorProfile(uid, schoolOf(req));
    res.json({ ok: true });
  }),
);

export async function syncTutorProfile(uid: string, schoolId: string) {
  const [userSnap, profSnap] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('profiles').doc(uid).get(),
  ]);
  if (!profSnap.exists || !userSnap.exists) return;
  const u = userSnap.data()!;
  await profSnap.ref.update({
    displayName: u['displayName'],
    bio: u['bio'],
    questionnaire: u['questionnaire'],
    availability: u['availability'],
    schoolId,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

meRouter.delete(
  '/me',
  wrap(async (req, res) => {
    const uid = uidOf(req);
    const batch = db.batch();
    batch.delete(db.collection('users').doc(uid));
    batch.delete(db.collection('profiles').doc(uid));
    const quals = await db.collection('qualifications').where('uid', '==', uid).get();
    quals.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await auth.deleteUser(uid);
    res.json({ ok: true });
  }),
);
