import type { SubsiteId } from '../types/portal';

/**
 * Local Saved Drafts Store for Guests & Signed-In Users.
 * Lets users draft posts, save multiple ideas, switch between them cleanly,
 * and resume publishing in one click after signing in.
 */

const SAVED_DRAFTS_KEY = 'chatfxp_saved_drafts_v1';
const MAX_DRAFTS = 12;

export interface SavedPostDraft {
  id: string;
  subsite: SubsiteId;
  category: string;
  title: string;
  body: string;
  city: string;
  priceStr: string;
  mediaUrl: string;
  isAnonymous: boolean;
  updatedAtMs: number;
}

export function loadSavedDrafts(): SavedPostDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((d): d is SavedPostDraft => Boolean(d && typeof d.id === 'string')).slice(0, MAX_DRAFTS)
      : [];
  } catch {
    return [];
  }
}

export function upsertSavedDraft(draft: Omit<SavedPostDraft, 'id' | 'updatedAtMs'> & { id?: string }): SavedPostDraft[] {
  const existing = loadSavedDrafts();
  const id = draft.id || `draft-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const entry: SavedPostDraft = {
    ...draft,
    id,
    updatedAtMs: Date.now(),
  };
  const next = [entry, ...existing.filter((d) => d.id !== id)].slice(0, MAX_DRAFTS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

export function deleteSavedDraft(id: string): SavedPostDraft[] {
  const next = loadSavedDrafts().filter((d) => d.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}
