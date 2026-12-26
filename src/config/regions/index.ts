import { IL_REGION_PACK } from './IL';
import { US_REGION_PACK } from './US';
import type { RegionCode, RegionPack } from './types';

export type { RegionCode, RegionFeatureFlags, RegionPack, RegionStrings } from './types';
export { IL_REGION_PACK } from './IL';
export { US_REGION_PACK } from './US';

export const REGION_STORAGE_KEY = 'chatfxp-region-pack-v1';

export const REGION_PACKS: Readonly<Record<RegionCode, RegionPack>> = {
  IL: IL_REGION_PACK,
  US: US_REGION_PACK,
};

export const AVAILABLE_REGIONS: readonly RegionPack[] = [IL_REGION_PACK, US_REGION_PACK];

export function isRegionCode(value: unknown): value is RegionCode {
  return value === 'IL' || value === 'US';
}

export function getRegionPack(code: RegionCode): RegionPack {
  return REGION_PACKS[code] || IL_REGION_PACK;
}

/**
 * Resolves initial region deterministically:
 * 1. Explicit URL query param `?region=US|IL`
 * 2. Persisted user region choice (`chatfxp-region-pack-v1`)
 * 3. Default IL (preserving chatfxp.com primary Hebrew community experience)
 */
export function detectInitialRegionCode(): RegionCode {
  if (typeof window === 'undefined') return 'IL';
  try {
    const param = new URLSearchParams(window.location.search).get('region')?.toUpperCase();
    if (isRegionCode(param)) return param;
  } catch {
    // ignore URL parse error
  }
  try {
    const saved = window.localStorage.getItem(REGION_STORAGE_KEY)?.toUpperCase();
    if (isRegionCode(saved)) return saved;
  } catch {
    // ignore storage access error
  }
  return 'IL';
}
