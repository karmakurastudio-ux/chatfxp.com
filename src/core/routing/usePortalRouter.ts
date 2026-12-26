import { PORTAL_HUBS, resolveInitialSubsiteFromUrl } from '../../config/portalHubs';
import type { SubsiteId } from '../../types/portal';

export type ShellTabId = 'home' | 'video' | 'games' | 'spirituality' | 'inbox' | 'you';

export interface DeterministicRouteState {
  activeTab: ShellTabId;
  activeSubsite: SubsiteId;
  showHomeHubOverview: boolean;
}

const VALID_SHELL_TABS = new Set<ShellTabId>([
  'home',
  'video',
  'games',
  'spirituality',
  'inbox',
  'you',
]);

/**
 * Checks whether the current URL explicitly requests a non-home vertical/tab via:
 * - query params (`?hub=...`, `?subsite=...`, `?tab=...`)
 * - non-root path (`/forum`, `/news`, `/nightlife`, `/travel`, `/shabbat`, `/topics`, etc.)
 * - dedicated custom subdomain (e.g., `forum.chatfxp.com`, `news.chatfxp.com`)
 */
export function hasExplicitUrlHubSelection(
  customDomains?: Partial<Record<SubsiteId, string>>,
): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('hub') || params.get('subsite') || params.get('tab')) return true;
  if (window.location.pathname && window.location.pathname !== '/') return true;
  const host = window.location.hostname.toLowerCase().replace(/^www\./, '');
  if (host && host !== 'chatfxp.com' && host !== 'localhost' && !host.endsWith('.workers.dev')) {
    // Check if host explicitly maps to a subsite subdomain
    const mapped = resolveInitialSubsiteFromUrl(customDomains);
    if (mapped && host.includes(mapped)) return true;
  }
  return false;
}

/**
 * Deterministic Start-Screen Resolver (Single Source of Truth):
 * - `/` ALWAYS resolves to `home` (`For You` open feed: `activeTab='home'`, `showHomeHubOverview=true`).
 * - Never hijacks `/` using stale `localStorage` route state.
 * - Only explicit URL paths, query params, or subdomains override the start screen.
 */
export function resolveDeterministicInitialRoute(
  customDomains?: Partial<Record<SubsiteId, string>>,
): DeterministicRouteState {
  const defaultState: DeterministicRouteState = {
    activeTab: 'home',
    activeSubsite: 'forum',
    showHomeHubOverview: true,
  };

  if (typeof window === 'undefined') return defaultState;

  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab') as ShellTabId | null;
  if (tabParam && VALID_SHELL_TABS.has(tabParam)) {
    return {
      activeTab: tabParam,
      activeSubsite: resolveInitialSubsiteFromUrl(customDomains),
      showHomeHubOverview: tabParam === 'home' && !params.get('hub') && !params.get('subsite'),
    };
  }

  const explicitHub = params.get('hub') || params.get('subsite');
  if (explicitHub && PORTAL_HUBS.some((h) => h.id === explicitHub)) {
    return {
      activeTab: 'home',
      activeSubsite: explicitHub as SubsiteId,
      showHomeHubOverview: false,
    };
  }

  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const pathToSubsite: Record<string, SubsiteId> = {
    '/forum': 'forum',
    '/news': 'news',
    '/nightlife': 'nightlife',
    '/travel': 'partners',
    '/sector51': 'sector51',
    '/stage': 'stage',
    '/marketplace': 'marketplace',
    '/jobs': 'jobs',
    '/meme': 'meme',
    '/ask': 'ask',
  };
  if (pathname in pathToSubsite) {
    return {
      activeTab: 'home',
      activeSubsite: pathToSubsite[pathname],
      showHomeHubOverview: false,
    };
  }
  if (pathname === '/shabbat') {
    return {
      activeTab: 'spirituality',
      activeSubsite: 'forum',
      showHomeHubOverview: false,
    };
  }

  // Dedicated subdomain (e.g. forum.chatfxp.com)
  if (hasExplicitUrlHubSelection(customDomains)) {
    return {
      activeTab: 'home',
      activeSubsite: resolveInitialSubsiteFromUrl(customDomains),
      showHomeHubOverview: false,
    };
  }

  // Deterministic root `/` -> For You open feed
  return defaultState;
}
