import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../firebase';
import { clearTtlCache, readTtlCache, writeTtlCache } from '../services/ttlCache';

export interface CachedAuthSnapshot {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

interface AuthContextValue {
  authUser: User | null;
  authReady: boolean;
  cachedSession: CachedAuthSnapshot | null;
  signInWithGoogle: () => Promise<User | null>;
  signInOrUpEmail: (mode: 'signin' | 'signup', email: string, password: string, displayName?: string) => Promise<User>;
  signOutUser: () => Promise<void>;
}

const AUTH_CACHE_KEY = 'auth-session-snapshot';
const AUTH_TTL_MS = 24 * 60 * 60_000;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cachedSession, setCachedSession] = useState<CachedAuthSnapshot | null>(() => {
    return readTtlCache<CachedAuthSnapshot>(AUTH_CACHE_KEY)?.value || null;
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        const snapshot: CachedAuthSnapshot = {
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'חבר קהילה',
          email: user.email || '',
          photoURL: user.photoURL || '',
        };
        setCachedSession(snapshot);
        writeTtlCache(AUTH_CACHE_KEY, snapshot, AUTH_TTL_MS);
      } else {
        setCachedSession(null);
        clearTtlCache(AUTH_CACHE_KEY);
      }
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  }, []);

  const signInOrUpEmail = useCallback(
    async (mode: 'signin' | 'signup', email: string, password: string, displayName?: string) => {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName?.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
        return cred.user;
      }
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    },
    [],
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setCachedSession(null);
    clearTtlCache(AUTH_CACHE_KEY);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authUser,
      authReady,
      cachedSession,
      signInWithGoogle,
      signInOrUpEmail,
      signOutUser,
    }),
    [authUser, authReady, cachedSession, signInWithGoogle, signInOrUpEmail, signOutUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used inside AuthProvider');
  }
  return ctx;
}
