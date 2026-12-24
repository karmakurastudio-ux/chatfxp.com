import type { SubsiteId } from '../types/portal';
import {
  LIBRARY_AMBIENT_PRESETS,
  type LibraryAmbientPreset,
  type LibraryAmbientPresetId,
} from '../utils/ambientSoundSynth';
import grandLibraryBackdropImg from '../assets/images/grand_library_backdrop_1798110251656.webp';

export interface SubsiteAmbientSuggestion {
  sessionStorageKey: string;
  promptHe: string;
  defaultPresetId: LibraryAmbientPresetId;
  presets: readonly LibraryAmbientPreset[];
}

export interface SubsiteThemeSpec {
  id: string;
  labelHe: string;
  /** High-resolution local atmospheric wallpaper image */
  backdropImageUrl: string;
  /** Rich CSS fallback gradient if image is still loading or blocked */
  fallbackGradientLight: string;
  fallbackGradientDark: string;
  /** Soft tint veil over the blurred image to guarantee card legibility */
  veilLight: string;
  veilDark: string;
  /** Warm candlelight / radial glow overlay */
  glowLight: string;
  glowDark: string;
  /** Optional subtle blur applied to the photographic backdrop */
  backdropBlurClass: string;
  /** Optional non-intrusive 1-tap ambient audio suggestion when entering this subsite */
  ambientSuggestion?: SubsiteAmbientSuggestion;
}

/**
 * Extensible Subsite Theme Engine.
 * Subsites not listed here cleanly inherit the default Main Feed lush jungle backdrop.
 */
export const SUBSITE_THEMES: Partial<Record<SubsiteId, SubsiteThemeSpec>> = {
  stage: {
    id: 'grand_library',
    labelHe: 'הספרייה הגדולה · במה וספרות',
    backdropImageUrl: grandLibraryBackdropImg,
    fallbackGradientLight:
      'radial-gradient(circle at 75% 18%, #6b4322 0%, #3a2212 46%, #1f1209 100%)',
    fallbackGradientDark:
      'radial-gradient(circle at 75% 18%, #422611 0%, #1d1108 50%, #0e0804 100%)',
    veilLight:
      'linear-gradient(180deg, rgba(247, 238, 222, 0.34) 0%, rgba(44, 24, 10, 0.30) 52%, rgba(28, 15, 7, 0.44) 100%)',
    veilDark:
      'linear-gradient(180deg, rgba(16, 10, 6, 0.64) 0%, rgba(20, 12, 7, 0.58) 54%, rgba(12, 7, 4, 0.78) 100%)',
    glowLight:
      'radial-gradient(860px 460px at 78% 12%, rgba(251, 191, 36, 0.24), transparent 62%), radial-gradient(740px 480px at 18% 85%, rgba(180, 83, 9, 0.18), transparent 66%)',
    glowDark:
      'radial-gradient(820px 440px at 78% 12%, rgba(245, 158, 11, 0.18), transparent 64%), radial-gradient(700px 460px at 16% 88%, rgba(146, 64, 14, 0.16), transparent 66%)',
    backdropBlurClass: 'blur-[2.5px] scale-[1.04]',
    ambientSuggestion: {
      sessionStorageKey: 'chatfxp-ambient-suggest-dismissed-stage',
      promptHe: '🔥 להפעיל אווירת ספרייה (גשם קל ואח בוערת)?',
      defaultPresetId: 'fireplace_rain',
      presets: LIBRARY_AMBIENT_PRESETS,
    },
  },
};

export function getSubsiteTheme(subsite: SubsiteId | null | undefined): SubsiteThemeSpec | null {
  if (!subsite) return null;
  return SUBSITE_THEMES[subsite] ?? null;
}
