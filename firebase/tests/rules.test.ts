import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const verifiedClaims = (schoolId: string) => ({ email_verified: true, verified: true, schoolId });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'calconnect-rules-test',
    firestore: { rules: readFileSync(join(__dirname, '..', 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), { displayName: 'Alice', bio: '', schoolId: 'ucb', availability: [], questionnaire: null, wantsToTutor: false });
    await setDoc(doc(db, 'users/bob'), { displayName: 'Bob', bio: '', schoolId: 'ucb', availability: [], questionnaire: null, wantsToTutor: false });
    await setDoc(doc(db, 'profiles/bob'), { schoolId: 'ucb', status: 'active', subjects: ['calculus'] });
    await setDoc(doc(db, 'profiles/carol'), { schoolId: 'ucla', status: 'active', subjects: ['calculus'] });
    await setDoc(doc(db, 'subjects/calculus/questions/q1'), { prompt: 'x', choices: [], answerIndex: 0 });
    await setDoc(doc(db, 'sessions/s1'), { participants: ['alice', 'bob'], status: 'accepted' });
    await setDoc(doc(db, 'sessions/s2'), { participants: ['bob', 'dave'], status: 'accepted' });
  });
});

describe('users', () => {
  it('lets owners read their own doc only', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertSucceeds(getDoc(doc(alice, 'users/alice')));
    await assertFails(getDoc(doc(alice, 'users/bob')));
  });
  it('blocks privilege and school changes', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertSucceeds(updateDoc(doc(alice, 'users/alice'), { displayName: 'Al', bio: 'hi', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(alice, 'users/alice'), { schoolId: 'ucla' }));
    await assertFails(updateDoc(doc(alice, 'users/alice'), { status: 'active' }));
  });
});

describe('profiles', () => {
  it('only shows same-school active profiles to verified users', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertSucceeds(getDoc(doc(alice, 'profiles/bob')));
    await assertFails(getDoc(doc(alice, 'profiles/carol')));
    const unverified = env.authenticatedContext('eve', { email_verified: true }).firestore();
    await assertFails(getDoc(doc(unverified, 'profiles/bob')));
    await assertFails(setDoc(doc(alice, 'profiles/alice'), { schoolId: 'ucb', status: 'active', subjects: ['calculus'] }));
  });
});

describe('question bank and server-only data', () => {
  it('is unreadable and unwritable from clients', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertFails(getDoc(doc(alice, 'subjects/calculus/questions/q1')));
    await assertFails(setDoc(doc(alice, 'attempts/a1'), { uid: 'alice' }));
    await assertFails(setDoc(doc(alice, 'qualifications/alice_calculus'), { uid: 'alice', subjectId: 'calculus' }));
    await assertFails(setDoc(doc(alice, 'reviews/r1'), { rating: 5 }));
  });
});

describe('sessions and messages', () => {
  it('limits access to participants', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertSucceeds(getDoc(doc(alice, 'sessions/s1')));
    await assertFails(getDoc(doc(alice, 'sessions/s2')));
    await assertFails(updateDoc(doc(alice, 'sessions/s1'), { status: 'completed' }));
  });
  it('validates messages', async () => {
    const alice = env.authenticatedContext('alice', verifiedClaims('ucb')).firestore();
    await assertSucceeds(setDoc(doc(alice, 'sessions/s1/messages/m1'), { senderId: 'alice', text: 'hello', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(alice, 'sessions/s1/messages/m2'), { senderId: 'bob', text: 'spoof', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(alice, 'sessions/s1/messages/m3'), { senderId: 'alice', text: 'x'.repeat(1001), createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(alice, 'sessions/s2/messages/m4'), { senderId: 'alice', text: 'hi', createdAt: serverTimestamp() }));
  });
});
