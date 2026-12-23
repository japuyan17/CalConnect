import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { auth } from '@/lib/firebase';
import type { Me } from '@/lib/types';

type Status = 'loading' | 'signed_out' | 'needs_email' | 'needs_onboarding' | 'ready';

type Ctx = {
  status: Status;
  user: User | null;
  me: Me | null;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resendVerification: () => Promise<void>;
  checkVerification: () => Promise<void>;
  reloadMe: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const resolve = useCallback(async (u: User | null) => {
    setUser(u);
    if (!u) {
      setMe(null);
      return setStatus('signed_out');
    }
    const token = await u.getIdTokenResult();
    if (!u.emailVerified || token.claims['verified'] !== true) {
      setMe(null);
      return setStatus('needs_email');
    }
    try {
      const profile = await api<Me>('/me');
      setMe(profile);
      setStatus(profile.questionnaire && profile.displayName ? 'ready' : 'needs_onboarding');
    } catch {
      setStatus('needs_email');
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, (u) => void resolve(u)), [resolve]);

  const value = useMemo<Ctx>(
    () => ({
      status,
      user,
      me,
      signUp: async (email, password) => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
      },
      signIn: async (email, password) => {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      },
      signOut: () => fbSignOut(auth),
      resendVerification: async () => {
        if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      },
      checkVerification: async () => {
        const u = auth.currentUser;
        if (!u) return;
        await u.reload();
        if (!u.emailVerified) throw new Error('Email not verified yet. Open the link we sent you, then try again.');
        await u.getIdToken(true);
        await api('/auth/complete-verification', { method: 'POST', body: {} });
        await u.getIdToken(true);
        await resolve(u);
      },
      reloadMe: async () => resolve(auth.currentUser),
    }),
    [status, user, me, resolve],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): Ctx {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
