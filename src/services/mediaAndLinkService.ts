import { compressImageFileToDataUrl, saveLocalPhoto } from '../utils/richContent';

export interface RichLinkPreviewData {
  url: string;
  domain: string;
  title: string;
  description: string;
  imageUrl?: string;
  siteName?: string;
  source: 'api' | 'fallback';
}

export interface PhotoUploadResult {
  url: string;
  source: 'r2_api' | 'local_preview';
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

const linkPreviewCache = new Map<string, RichLinkPreviewData>();

export function parseSafeHttpUrl(rawUrl: string): URL | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      /^127\.|^10\.|^192\.168\.|^0\.|^169\.254\./.test(host) ||
      host === '[::1]'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractFirstHttpUrl(text: string): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  if (!match) return null;
  const cleaned = match[0].replace(/[),.!?;:]+$/, '');
  const valid = parseSafeHttpUrl(cleaned);
  return valid ? valid.toString() : null;
}

function buildFallbackLinkPreview(parsed: URL): RichLinkPreviewData {
  const domain = parsed.hostname.replace(/^www\./i, '');
  const pathParts = parsed.pathname
    .split('/')
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    })
    .filter(Boolean);
  const lastSlug = pathParts[pathParts.length - 1]
    ?.replace(/[-_]+/g, ' ')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .trim();

  const knownSites: Record<string, { siteName: string; desc: string }> = {
    'ynet.co.il': { siteName: 'ynet', desc: 'כתבה ומבזק מתוך ynet — חדשות, כלכלה ותרבות מישראל.' },
    'calcalist.co.il': { siteName: 'כלכליסט', desc: 'דיווח כלכלה, שוק ההון והייטק מתוך כלכליסט.' },
    'geektime.co.il': { siteName: 'גיקטיים', desc: 'חדשות טכנולוגיה, סטארטאפים ובינה מלאכותית.' },
    'walla.co.il': { siteName: 'וואלה!', desc: 'עדכוני חדשות, בידור, סלבס ותרבות.' },
    'github.com': { siteName: 'GitHub', desc: 'פרויקט קוד פתוח ומאגר פיתוח ב-GitHub.' },
    'youtube.com': { siteName: 'YouTube', desc: 'סרטון וידאו או סט מוזיקלי ב-YouTube.' },
    'youtu.be': { siteName: 'YouTube', desc: 'סרטון וידאו או סט מוזיקלי ב-YouTube.' },
    'open.spotify.com': { siteName: 'Spotify', desc: 'פלייליסט, רצועה או פודקאסט ב-Spotify.' },
    'soundcloud.com': { siteName: 'SoundCloud', desc: 'סט DJ ומוזיקה עצמאית ב-SoundCloud.' },
    'chatfxp.com': { siteName: 'chatfxp.com', desc: 'דיון ועדכון מתוך קהילת chatfxp.com.' },
  };

  const matchedKey = Object.keys(knownSites).find((k) => domain === k || domain.endsWith(`.${k}`));
  const known = matchedKey ? knownSites[matchedKey] : null;

  const title =
    lastSlug && lastSlug.length >= 3
      ? `${lastSlug.slice(0, 90)}${known ? ` · ${known.siteName}` : ''}`
      : known
        ? `${known.siteName} — קישור משותף`
        : `${domain} — קישור משותף`;

  const description = known
    ? known.desc
    : `תצוגה מקדימה לקישור חיצוני מ-${domain}. לחץ לפתיחה בחלון חדש.`;

  const imageUrl =
    parsed.hostname.includes('youtube.com') && parsed.searchParams.get('v')
      ? `https://i.ytimg.com/vi/${encodeURIComponent(parsed.searchParams.get('v') || '')}/hqdefault.jpg`
      : parsed.hostname === 'youtu.be' && pathParts[0]
        ? `https://i.ytimg.com/vi/${encodeURIComponent(pathParts[0])}/hqdefault.jpg`
        : undefined;

  return {
    url: parsed.toString(),
    domain,
    title,
    description,
    imageUrl,
    siteName: known?.siteName || domain,
    source: 'fallback',
  };
}

/**
 * Fetches rich OpenGraph link preview metadata via relative `/api/link-preview`
 * with an instant safe client-side OpenGraph fallback when previewing without a live Worker.
 */
export async function fetchLinkPreview(rawUrl: string): Promise<RichLinkPreviewData | null> {
  const parsed = parseSafeHttpUrl(rawUrl);
  if (!parsed) return null;

  const normalized = parsed.toString();
  const cached = linkPreviewCache.get(normalized);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`/api/link-preview?url=${encodeURIComponent(normalized)}`, {
      method: 'GET',
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          ok?: boolean;
          title?: string;
          description?: string;
          image?: string;
          imageUrl?: string;
          domain?: string;
          siteName?: string;
        };
        if (data && (data.title || data.description)) {
          const safeImg = parseSafeHttpUrl(data.imageUrl || data.image || '')?.toString();
          const result: RichLinkPreviewData = {
            url: normalized,
            domain: (data.domain || parsed.hostname.replace(/^www\./i, '')).slice(0, 80),
            title: String(data.title || parsed.hostname).trim().slice(0, 140),
            description: String(data.description || '').trim().slice(0, 220),
            imageUrl: safeImg,
            siteName: String(data.siteName || data.domain || parsed.hostname).slice(0, 60),
            source: 'api',
          };
          linkPreviewCache.set(normalized, result);
          return result;
        }
      }
    }
  } catch {
    // Graceful client-side OpenGraph fallback
  }

  const fallback = buildFallbackLinkPreview(parsed);
  linkPreviewCache.set(normalized, fallback);
  return fallback;
}

/**
 * Uploads a validated image to Cloudflare R2 via relative `POST /api/upload`,
 * falling back seamlessly to compressed local preview storage when running in AI Studio preview.
 */
export async function uploadPhotoToR2(
  file: File,
  authToken?: string | null,
): Promise<PhotoUploadResult> {
  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    throw new Error('ניתן להעלות תמונות בפורמט JPG, PNG, WebP או GIF בלבד.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('גודל התמונה חורג מ-5MB. בחר תמונה קטנה יותר.');
  }

  try {
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: formData,
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as { ok?: boolean; url?: string; imageUrl?: string };
        const uploadedUrl = data?.url || data?.imageUrl;
        if (uploadedUrl && (uploadedUrl.startsWith('/') || parseSafeHttpUrl(uploadedUrl))) {
          return { url: uploadedUrl, source: 'r2_api' };
        }
      }
    }
  } catch {
    // Fallback to local compressed preview token in AI Studio preview
  }

  const dataUrl = await compressImageFileToDataUrl(file);
  const localToken = saveLocalPhoto(dataUrl);
  return { url: localToken, source: 'local_preview' };
}
