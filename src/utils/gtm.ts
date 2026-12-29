declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

const GTM_SCRIPT_ID = 'chatfxp-gtm-script';
const VALID_GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,16}$/i;

/**
 * Env-driven Google Tag Manager bootstrap.
 * Set `VITE_GTM_ID=GTM-XXXXXXX` in your build environment to activate GTM without editing code.
 * Safely skips injection if unset, empty, or still a placeholder like `GTM-XXXXXXX`.
 */
export function initGoogleTagManager(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const rawId = String(import.meta.env.VITE_GTM_ID ?? '').trim();
  if (!rawId || /^GTM-X+$/i.test(rawId) || !VALID_GTM_ID_PATTERN.test(rawId)) {
    return;
  }

  if (document.getElementById(GTM_SCRIPT_ID)) return;

  const containerId = rawId.toUpperCase();
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    'gtm.start': Date.now(),
    event: 'gtm.js',
  });

  const script = document.createElement('script');
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(script);
}
