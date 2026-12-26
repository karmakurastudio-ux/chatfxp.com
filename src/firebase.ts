import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const PRIVACY_POLICY_VERSION = '2026-04-v1';

export function detectSafeLocaleAndCountry(): { locale: string; countryCode: string } {
  let locale = 'he-IL';
  let countryCode = 'IL';
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      const cleanLoc = navigator.language.trim().slice(0, 16);
      if (/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(cleanLoc)) {
        locale = cleanLoc;
      }
      const parts = cleanLoc.split('-');
      if (parts.length > 1 && /^[a-zA-Z]{2}$/.test(parts[1])) {
        countryCode = parts[1].toUpperCase();
      }
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('America/') && countryCode === 'IL') countryCode = 'US';
    else if (tz.startsWith('Europe/London') && countryCode === 'IL') countryCode = 'GB';
    else if (tz === 'Asia/Jerusalem') countryCode = 'IL';
  } catch {
    // Keep safe defaults
  }
  return { locale, countryCode };
}

function resolveFirebaseAuthDomain(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host === 'chatfxp.com' || host.endsWith('.chatfxp.com')) {
      return 'www.chatfxp.com';
    }
  }
  return firebaseConfig.authDomain;
}

const app = initializeApp({
  ...firebaseConfig,
  authDomain: resolveFirebaseAuthDomain(),
});

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function createScalableFirestore(): Firestore {
  const isBrowser = typeof window !== 'undefined';
  const embedded = isEmbeddedIframe();
  try {
    return initializeFirestore(
      app,
      {
        localCache:
          isBrowser && !embedded
            ? persistentLocalCache({
                tabManager: persistentMultipleTabManager(),
              })
            : memoryLocalCache(),
        ignoreUndefinedProperties: true,
        ...(isBrowser
          ? {
              // Avoids 10s WebChannel streaming stalls behind iframe/preview/proxy intermediaries
              experimentalForceLongPolling: true,
              experimentalLongPollingOptions: { timeoutSeconds: 20 },
            }
          : {}),
      },
      FIRESTORE_DATABASE_ID,
    );
  } catch {
    return getFirestore(app, FIRESTORE_DATABASE_ID);
  }
}

export const db: Firestore = createScalableFirestore();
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
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://chatfxp.com';
  const authDomain = firebaseConfig.authDomain;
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

let connectionTestStarted = false;

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const isOfflineErr =
      error instanceof Error &&
      (error.message.includes('the client is offline') ||
        error.message.includes('Could not reach Cloud Firestore backend'));
    if (!isOfflineErr) return;

    // Retry once after a short backoff before flagging configuration
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (retryError) {
      if (
        retryError instanceof Error &&
        (retryError.message.includes('the client is offline') ||
          retryError.message.includes('Could not reach Cloud Firestore backend'))
      ) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
}

if (!connectionTestStarted) {
  connectionTestStarted = true;
  void testConnection();
}
