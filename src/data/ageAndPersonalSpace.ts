import { SUBSITES, type SubsiteId } from '../types/portal';
import type { UserBelongingProfile } from './siteManifest';

export interface PersonalMusicItem {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export interface PersonalVideoItem {
  id: string;
  title: string;
  youtubeId: string;
  tag: string;
}

export interface HobbyTileOption {
  id: string;
  labelHe: string;
  shortDescHe: string;
  emoji: string;
  relatedSubsites: SubsiteId[];
}

export interface PersonalSpaceData {
  onboardingDone: boolean;
  hobbies: string[];
  pets: string[];
  pinnedMusic: PersonalMusicItem[];
  pinnedVideos: PersonalVideoItem[];
  moodStatus: string;
}

export const PET_TILES: readonly { id: string; labelHe: string; emoji: string }[] = [
  { id: 'כלב', labelHe: 'כלב', emoji: '🐶' },
  { id: 'חתול', labelHe: 'חתול', emoji: '🐱' },
  { id: 'תוכי', labelHe: 'תוכי / ציפור', emoji: '🦜' },
  { id: 'דגים', labelHe: 'אקווריום', emoji: '🐠' },
  { id: 'אוהב חיות', labelHe: 'אוהב חיות', emoji: '🐾' },
];

export const HOBBY_TILES: readonly HobbyTileOption[] = [
  {
    id: 'טיולים ונוודות',
    labelHe: 'טיולים ונוודות',
    shortDescHe: 'שותפים, מזרח, אירופה',
    emoji: '✈️',
    relatedSubsites: ['partners', 'forum'],
  },
  {
    id: 'טכנולוגיה ו-AI',
    labelHe: 'טכנולוגיה ו-AI',
    shortDescHe: 'חומרה, קוד וגאדג׳טים',
    emoji: '💻',
    relatedSubsites: ['sector51', 'forum'],
  },
  {
    id: 'מוזיקה וסטנדאפ',
    labelHe: 'מוזיקה וסטנדאפ',
    shortDescHe: 'פלייליסטים והופעות',
    emoji: '🎧',
    relatedSubsites: ['forum', 'meme', 'stage'],
  },
  {
    id: 'תיכון ואוניברסיטה',
    labelHe: 'לימודים ומחזור',
    shortDescHe: 'חברים מהמחזור והאקדמיה',
    emoji: '🎓',
    relatedSubsites: ['hevre', 'schoolsux', 'forum'],
  },
  {
    id: 'עבודה וקריירה',
    labelHe: 'עבודה וקריירה',
    shortDescHe: 'משרות, הייטק וטיפים',
    emoji: '💼',
    relatedSubsites: ['jobs', 'tips'],
  },
  {
    id: 'דילים ויד שנייה',
    labelHe: 'דילים ויד שנייה',
    shortDescHe: 'קנייה, מכירה ומבצעים',
    emoji: '🛍️',
    relatedSubsites: ['marketplace', 'mekusharim'],
  },
  {
    id: 'זוגיות והיכרויות',
    labelHe: 'זוגיות והיכרויות',
    shortDescHe: 'חיבורים קרובים אליך',
    emoji: '❤️',
    relatedSubsites: ['dating', 'shlish', 'babylee'],
  },
  {
    id: 'חיי לילה ומסיבות',
    labelHe: 'חיי לילה ומסיבות',
    shortDescHe: 'גלריות, ליינים ומועדונים',
    emoji: '🪩',
    relatedSubsites: ['nightlife', 'partners'],
  },
  {
    id: 'חדשות ואקטואליה',
    labelHe: 'חדשות ואקטואליה',
    shortDescHe: 'מבזקים חיים וביטחון',
    emoji: '📰',
    relatedSubsites: ['news', 'forum'],
  },
  {
    id: 'כתיבה ויצירה',
    labelHe: 'כתיבה ויצירה',
    shortDescHe: 'שירה, סיפורים ומימים',
    emoji: '✍️',
    relatedSubsites: ['stage', 'meme'],
  },
  {
    id: 'ייעוץ ותמיכה',
    labelHe: 'ייעוץ וטיפים',
    shortDescHe: 'שאלות אנונימיות וחוכמת המונים',
    emoji: '💡',
    relatedSubsites: ['ask', 'tips'],
  },
  {
    id: 'גאווה וקהילה',
    labelHe: 'קהילת הגאווה',
    shortDescHe: 'מרחב בטוח, מוזיקה ואירועים',
    emoji: '🌈',
    relatedSubsites: ['proud', 'forum'],
  },
];

export const CURATED_PERSONAL_MUSIC: readonly PersonalMusicItem[] = [
  {
    id: 'pm-dov-standup',
    title: 'לשחרר את הדב — סטנדאפ והומור ישראלי',
    subtitle: 'סטנדאפ ישראלי מאומת ב-Spotify · מצחיק ברקע',
    url: 'https://open.spotify.com/show/6bcWODxao3AI48YzWpF6g5',
  },
  {
    id: 'pm-amiram-standup',
    title: 'אמירם וחברים טובים — פודקאסט סטנדאפ',
    subtitle: 'סטנדאפ ישראלי ב-Spotify · פרקים מלאים',
    url: 'https://open.spotify.com/show/6FMwhXdlY3KTmKalpA0Oj5',
  },
  {
    id: 'pm-lofi-focus',
    title: 'Lo-Fi Beats לעבודה אונליין ולימודים',
    subtitle: 'פוקוס שקט וזרימה · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
  },
  {
    id: 'pm-dance-party',
    title: 'Dance Party & Tel Aviv Club Vibes',
    subtitle: 'אנרגיה, קלאב והאוס · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
  },
];

export const CURATED_PERSONAL_VIDEOS: readonly PersonalVideoItem[] = [
  {
    id: 'pv-shahar-new',
    title: 'שחר חסון — קטע סטנדאפ חדש (YouTube)',
    youtubeId: 'CZZpzX1Cw6U',
    tag: 'סטנדאפ וצחוק',
  },
  {
    id: 'pv-standup-factory',
    title: 'סטנדאפ פקטורי — ערב פתוח תל אביב',
    youtubeId: 'kW7hDkZoY70',
    tag: 'סטנדאפ וצחוק',
  },
  {
    id: 'pv-tuna-live',
    title: 'טונה — ציוד כבד (היפ-הופ עברי)',
    youtubeId: 'ssCtbp9PPdM',
    tag: 'מוזיקה בעברית',
  },
  {
    id: 'pv-tech-ltt',
    title: 'Linus Tech Tips — חומרה, AI וגיימינג',
    youtubeId: 'LE1G-j-CUIw',
    tag: 'טכנולוגיה וחומרה',
  },
];

export const SELF_AVATAR_PRESETS: readonly {
  id: string;
  labelHe: string;
  dataUrl: string;
}[] = [
  {
    id: 'self-ocean',
    labelHe: 'נווד ים',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#14b8a6"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">🧭</text></svg>`,
      ),
  },
  {
    id: 'self-music',
    labelHe: 'דיג׳יי ומוזיקה',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#16a34a"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">🎧</text></svg>`,
      ),
  },
  {
    id: 'self-tech',
    labelHe: 'גיימר ו-AI',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#4338ca"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">⚡</text></svg>`,
      ),
  },
  {
    id: 'self-sunset',
    labelHe: 'יוצר ותוכן',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ea580c"/><stop offset="100%" stop-color="#e11d48"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">🔥</text></svg>`,
      ),
  },
  {
    id: 'self-grad',
    labelHe: 'סטודנט וחבר׳ה',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0369a1"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">🎓</text></svg>`,
      ),
  },
  {
    id: 'self-cat',
    labelHe: 'וייב רגוע',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#db2777"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><text x="60" y="74" text-anchor="middle" font-size="54">🦊</text></svg>`,
      ),
  },
];

const PERSONAL_SPACE_KEY_PREFIX = 'chatfxp-personal-space-v1:';

export function defaultPersonalSpace(): PersonalSpaceData {
  return {
    onboardingDone: false,
    hobbies: ['טיולים ונוודות', 'טכנולוגיה ו-AI', 'מוזיקה וסטנדאפ'],
    pets: [],
    pinnedMusic: [CURATED_PERSONAL_MUSIC[0], CURATED_PERSONAL_MUSIC[2]],
    pinnedVideos: [CURATED_PERSONAL_VIDEOS[0], CURATED_PERSONAL_VIDEOS[1]],
    moodStatus: 'זמין לשיחה וטיפים',
  };
}

export function loadPersonalSpace(uid: string | null): PersonalSpaceData {
  if (typeof window === 'undefined') return defaultPersonalSpace();
  try {
    const key = `${PERSONAL_SPACE_KEY_PREFIX}${uid || 'guest'}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return defaultPersonalSpace();
    const parsed = JSON.parse(raw) as Partial<PersonalSpaceData>;
    return {
      onboardingDone: Boolean(parsed.onboardingDone),
      hobbies: Array.isArray(parsed.hobbies)
        ? parsed.hobbies.filter((x): x is string => typeof x === 'string').slice(0, 8)
        : defaultPersonalSpace().hobbies,
      pets: Array.isArray(parsed.pets)
        ? parsed.pets.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [],
      pinnedMusic: Array.isArray(parsed.pinnedMusic)
        ? parsed.pinnedMusic.slice(0, 8)
        : defaultPersonalSpace().pinnedMusic,
      pinnedVideos: Array.isArray(parsed.pinnedVideos)
        ? parsed.pinnedVideos.slice(0, 8)
        : defaultPersonalSpace().pinnedVideos,
      moodStatus: typeof parsed.moodStatus === 'string' ? parsed.moodStatus.slice(0, 60) : '',
    };
  } catch {
    return defaultPersonalSpace();
  }
}

export function savePersonalSpace(uid: string | null, data: PersonalSpaceData): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${PERSONAL_SPACE_KEY_PREFIX}${uid || 'guest'}`;
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (u.hostname.includes('youtu.be')) {
      const seg = u.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = u.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
    if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
      return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export function rankSubsitesForUser(
  hobbies: string[],
  belonging: UserBelongingProfile | null,
): SubsiteId[] {
  const scores = new Map<SubsiteId, number>();
  for (const s of SUBSITES) {
    let base = 10;
    if (s.id === 'forum') base = 24;
    if (s.id === 'sector51') base = 19;
    if (s.id === 'partners') base = 18;
    if (s.id === 'meme') base = 17;
    if (s.id === 'marketplace') base = 16;
    if (s.id === 'nightlife') base = 15;
    if (s.id === 'news') base = 14;
    if (s.id === 'hevre') base = 14;
    if (s.id === 'jobs') base = 13;
    scores.set(s.id, base);
  }

  for (const hobbyLabel of hobbies) {
    const tile = HOBBY_TILES.find((t) => t.id === hobbyLabel || t.labelHe === hobbyLabel);
    if (!tile) continue;
    for (const subId of tile.relatedSubsites) {
      if (scores.has(subId)) {
        scores.set(subId, (scores.get(subId) || 0) + 25);
      }
    }
  }

  if (belonging?.travelDestinations && scores.has('partners')) {
    scores.set('partners', (scores.get('partners') || 0) + 35);
  }
  if ((belonging?.highSchool || belonging?.university) && scores.has('hevre')) {
    scores.set('hevre', (scores.get('hevre') || 0) + 28);
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}
