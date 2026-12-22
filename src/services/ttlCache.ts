interface CacheEnvelope<T> {
  value: T;
  expiresAt: number;
  storedAt: number;
}

const CACHE_PREFIX = 'chatfxp-cache-v1:';

export function readTtlCache<T>(key: string): { value: T; isStale: boolean; storedAt: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || !('value' in parsed)) {
      return null;
    }
    return {
      value: parsed.value,
      isStale: Date.now() > parsed.expiresAt,
      storedAt: parsed.storedAt || 0,
    };
  } catch {
    return null;
  }
}

export function writeTtlCache<T>(key: string, value: T, ttlMs: number): void {
  if (typeof window === 'undefined') return;
  try {
    const envelope: CacheEnvelope<T> = {
      value,
      storedAt: Date.now(),
      expiresAt: Date.now() + Math.max(1000, ttlMs),
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearTtlCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
  } catch {
    // Ignore
  }
}
