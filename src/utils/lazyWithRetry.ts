import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOAD_GUARD_PREFIX = 'chatfxp_lazy_reload_v1:';
const RELOAD_COOLDOWN_MS = 15_000;

function isChunkFetchError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \d+ failed/i.test(
    message,
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function canAttemptSoftReload(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(`${RELOAD_GUARD_PREFIX}${key}`);
    const last = raw ? Number(raw) : 0;
    if (Number.isFinite(last) && Date.now() - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(`${RELOAD_GUARD_PREFIX}${key}`, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

/**
 * Resilient React.lazy wrapper that:
 * 1. Automatically retries the dynamic import once after a short delay if the dev server
 *    or CDN rotated a chunk hash.
 * 2. Clears the cooldown marker after a successful load so future recoveries work cleanly.
 * 3. Falls back to a single sessionStorage-guarded page reload ONLY if a stale chunk hash
 *    persists after retry (never enters a reload loop).
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  moduleKey?: string,
): LazyExoticComponent<T> {
  const safeKey = moduleKey || 'default';

  return lazy(async () => {
    try {
      const mod = await importer();
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(`${RELOAD_GUARD_PREFIX}${safeKey}`);
        } catch {
          // ignore storage restrictions
        }
      }
      return mod;
    } catch (firstErr) {
      // Short backoff retry handles Vite dev-server chunk re-optimization seamlessly
      await delay(280);
      try {
        const retried = await importer();
        if (typeof window !== 'undefined') {
          try {
            window.sessionStorage.removeItem(`${RELOAD_GUARD_PREFIX}${safeKey}`);
          } catch {
            // ignore
          }
        }
        return retried;
      } catch (secondErr) {
        if (isChunkFetchError(secondErr) || isChunkFetchError(firstErr)) {
          if (canAttemptSoftReload(safeKey)) {
            window.location.reload();
            return new Promise<{ default: T }>(() => {
              // Keep suspended while browser reloads fresh chunk manifest
            });
          }
        }
        throw secondErr;
      }
    }
  });
}
