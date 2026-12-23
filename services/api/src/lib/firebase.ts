import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { env } from '../config/env';

const app =
  getApps()[0] ??
  initializeApp({ projectId: env.FIREBASE_PROJECT_ID, credential: applicationDefault() });

export const auth = getAuth(app);
export const db = getFirestore(app);
export const appCheck = getAppCheck(app);
