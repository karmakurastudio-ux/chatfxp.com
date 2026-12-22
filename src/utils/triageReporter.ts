import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import type { TriageKind } from '../types/portal';

const RECENT_EVENT_KEYS = new Map<string, number>();
const DEDUPE_WINDOW_MS = 30_000;

export interface ReportFrictionPayload {
  kind: TriageKind;
  title: string;
  details: string;
  subsite?: string;
  sourcePath?: string;
  reporterUid: string | null | undefined;
  taggedFounder?: boolean;
}

/**
 * Automatically captures portal errors, failed logins, broken links,
 * media upload failures, flagged posts, and pending mod applications
 * into the Firestore triageItems queue for Founder & Admin triage.
 */
export async function reportPortalFriction(payload: ReportFrictionPayload): Promise<boolean> {
  if (!payload.reporterUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.reporterUid)) {
    return false;
  }

  const cleanTitle = payload.title.trim().slice(0, 155);
  const cleanDetails = payload.details.trim().slice(0, 980);
  const cleanSubsite = (payload.subsite || 'forum').trim().slice(0, 32);
  const cleanPath = (payload.sourcePath || (typeof window !== 'undefined' ? window.location.pathname : '/'))
    .trim()
    .slice(0, 235);

  if (cleanTitle.length < 2) return false;

  const dedupeKey = `${payload.kind}:${cleanSubsite}:${cleanTitle}`;
  const now = Date.now();
  const prev = RECENT_EVENT_KEYS.get(dedupeKey);
  if (prev && now - prev < DEDUPE_WINDOW_MS) {
    return false;
  }
  RECENT_EVENT_KEYS.set(dedupeKey, now);

  try {
    await addDoc(collection(db, 'triageItems'), {
      kind: payload.kind,
      title: cleanTitle,
      details: cleanDetails,
      subsite: cleanSubsite,
      status: 'waiting',
      taggedFounder: Boolean(payload.taggedFounder),
      sourcePath: cleanPath || '/',
      reporterUid: payload.reporterUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}
