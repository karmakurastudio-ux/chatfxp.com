import type { User as FirebaseUser } from 'firebase/auth';
import { ROOT_DOMAIN } from '../config/domains';

const SSO_HINT_COOKIE = 'cfxp_sso_active';
const SSO_BROADCAST_CHANNEL = 'chatfxp-cross-subdomain-sso-v1';
const SSO_STORAGE_KEY = 'chatfxp-sso-event-v1';

export interface CrossSubdomainSsoStatus {
  isRootDomainHost: boolean;
  cookieDomain: string;
  currentHost: string;
  ssoActive: boolean;
  uid?: string;
}

/**
 * Returns `.chatfxp.com` when running on chatfxp.com or any *.chatfxp.com subdomain,
 * enabling shared authentication hints across every subdomain.
 * On preview / localhost hosts, returns empty string (host-only cookie).
 */
export function resolveRootCookieDomain(hostname?: string): string {
  const host = (
    hostname ||
    (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase();
  if (host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`)) {
    return `.${ROOT_DOMAIN}`;
  }
  return '';
}

export function getCrossSubdomainSsoInfo(user: FirebaseUser | null): CrossSubdomainSsoStatus {
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : ROOT_DOMAIN;
  const cookieDomain = resolveRootCookieDomain(currentHost);
  return {
    isRootDomainHost: Boolean(cookieDomain),
    cookieDomain: cookieDomain || `.${ROOT_DOMAIN}`,
    currentHost,
    ssoActive: Boolean(user),
    uid: user?.uid,
  };
}

function setClientSsoHintCookie(active: boolean) {
  if (typeof document === 'undefined') return;
  const domainAttr = resolveRootCookieDomain();
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const baseParts = [
    `${SSO_HINT_COOKIE}=${active ? '1' : ''}`,
    'Path=/',
    'SameSite=Lax',
    active ? 'Max-Age=2592000' : 'Max-Age=0',
  ];
  if (domainAttr) {
    baseParts.push(`Domain=${domainAttr}`);
  }
  if (isHttps) {
    baseParts.push('Secure');
  }
  document.cookie = baseParts.join('; ');
}

function broadcastSsoEvent(type: 'signed_in' | 'signed_out', uid?: string) {
  if (typeof window === 'undefined') return;
  const payload = { type, uid: uid || null, ts: Date.now() };
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(SSO_BROADCAST_CHANNEL);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // ignore BroadcastChannel restrictions
  }
  try {
    window.localStorage.setItem(SSO_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota
  }
}

/**
 * Syncs verified Firebase Google Sign-In state to the root-domain SSO cookie (.chatfxp.com)
 * via our server endpoint and notifies any open subdomain tabs.
 */
export async function syncCrossSubdomainSsoSession(user: FirebaseUser): Promise<void> {
  setClientSsoHintCookie(true);
  broadcastSsoEvent('signed_in', user.uid);

  try {
    const idToken = await user.getIdToken();
    await fetch('/api/auth/sso-sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      credentials: 'include',
      body: JSON.stringify({
        subsiteHost: typeof window !== 'undefined' ? window.location.hostname : ROOT_DOMAIN,
      }),
    });
  } catch {
    // Non-blocking: Firebase client persistence remains authoritative
  }
}

/**
 * Clears the shared root-domain SSO session cookie (.chatfxp.com) and broadcasts sign-out
 * across all open subdomain tabs.
 */
export async function clearCrossSubdomainSsoSession(): Promise<void> {
  setClientSsoHintCookie(false);
  broadcastSsoEvent('signed_out');

  try {
    await fetch('/api/auth/sso-logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // ignore network failure on logout cleanup
  }
}

export function subscribeCrossSubdomainSso(
  onEvent: (event: { type: 'signed_in' | 'signed_out'; uid: string | null }) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  let channel: BroadcastChannel | null = null;

  try {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(SSO_BROADCAST_CHANNEL);
      channel.onmessage = (e: MessageEvent<{ type?: string; uid?: string | null }>) => {
        if (e.data?.type === 'signed_in' || e.data?.type === 'signed_out') {
          onEvent({ type: e.data.type, uid: e.data.uid ?? null });
        }
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== SSO_STORAGE_KEY || !e.newValue) return;
    try {
      const parsed = JSON.parse(e.newValue) as { type?: string; uid?: string | null };
      if (parsed.type === 'signed_in' || parsed.type === 'signed_out') {
        onEvent({ type: parsed.type, uid: parsed.uid ?? null });
      }
    } catch {
      // ignore malformed storage event
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
    }
  };
}
