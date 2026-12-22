import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const envAuthDomain =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_AUTH_DOMAIN
    ? String(import.meta.env.VITE_AUTH_DOMAIN).trim()
    : '';

const effectiveFirebaseConfig = {
  ...firebaseConfig,
  ...(envAuthDomain ? { authDomain: envAuthDomain } : {}),
};

const app = initializeApp(effectiveFirebaseConfig);

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);
export const auth = getAuth(app);

// Keep users signed in across sessions and across subdomains using local persistence + root SSO sync
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // ignore in restricted third-party iframe contexts where memory persistence is enforced
});

// Sole production login provider: Google OAuth strictly limited to openid, email, profile
export const GOOGLE_AUTH_SCOPES = ['openid', 'email', 'profile'] as const;
export const googleProvider = new GoogleAuthProvider();
GOOGLE_AUTH_SCOPES.forEach((scope) => googleProvider.addScope(scope));
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getAuthRuntimeConfig() {
  const liveDomain =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_URL
      ? String(import.meta.env.VITE_APP_URL).trim()
      : '') ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://chatfxp.com');
  const authDomain = effectiveFirebaseConfig.authDomain;
  const callbackUrl = `https://${authDomain}/__/auth/handler`;
  return {
    provider: 'google' as const,
    scopes: GOOGLE_AUTH_SCOPES,
    liveDomain,
    authDomain,
    cookieDomain: '.chatfxp.com',
    callbackUrl,
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
