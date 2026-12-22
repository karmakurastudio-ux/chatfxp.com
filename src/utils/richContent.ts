import {
  extractSpotifyRefs,
  extractYouTubeMediaRefs,
  type ZeroApiMediaRef,
} from './zeroApiMedia';

export interface EmojiCategory {
  id: string;
  labelHe: string;
  emojis: readonly string[];
}

export const EMOJI_CATEGORIES: readonly EmojiCategory[] = [
  {
    id: 'popular',
    labelHe: 'פופולרי',
    emojis: ['🔥', '😂', '❤️', '🙌', '👏', '🤯', '💯', '🚀', '✨', '👍', '👎', '🫡'],
  },
  {
    id: 'faces',
    labelHe: 'פרצופים',
    emojis: ['😀', '😎', '🥹', '🤣', '🤔', '😅', '🥳', '😤', '🤝', '😮', '😴', '🫶'],
  },
  {
    id: 'tech',
    labelHe: 'טק וגיימינג',
    emojis: ['💻', '🎮', '📱', '⚡', '🎧', '🎬', '📷', '🤖', '🛡️', '📈', '💡', '🔧'],
  },
  {
    id: 'israel',
    labelHe: 'ישראלי וכיף',
    emojis: ['🇮🇱', '☕', '🍕', '🥙', '🏖️', '🚗', '🏍️', '🎸', '🎤', '🏆', '🎓', '🪖'],
  },
  {
    id: 'hearts',
    labelHe: 'לבבות ותגובות',
    emojis: ['💙', '💜', '🧡', '💚', '🤍', '⭐', '🌟', '🎉', '💐', '🙏', '💪', '👀'],
  },
];

export interface BuiltInGifPreset {
  id: string;
  categoryHe: string;
  labelHe: string;
  captionHe: string;
  emoji: string;
  secondaryEmoji: string;
  bgClass: string;
  animation: 'bounce' | 'pulse' | 'wiggle' | 'float';
  keywords: readonly string[];
}

export const BUILTIN_GIF_PACK: readonly BuiltInGifPreset[] = [
  {
    id: 'lol-cry',
    categoryHe: 'צחוקים',
    labelHe: 'מת מצחוק 😂',
    captionHe: 'נשפכתי על הרצפה',
    emoji: '🤣',
    secondaryEmoji: '💀',
    bgClass: 'from-amber-400 via-yellow-500 to-orange-500',
    animation: 'wiggle',
    keywords: ['צחוק', 'מצחיק', 'lol', 'lmao', 'haha', 'מת', 'בדיחה', 'פיפי'],
  },
  {
    id: 'skull-dead',
    categoryHe: 'צחוקים',
    labelHe: 'אחי אני מת 💀',
    captionHe: 'אין דברים כאלה',
    emoji: '💀',
    secondaryEmoji: '😭',
    bgClass: 'from-slate-800 via-zinc-700 to-slate-900',
    animation: 'bounce',
    keywords: ['מת', 'שלד', 'dead', 'bruh', 'bro', 'אחי', 'נוער', 'צחוק'],
  },
  {
    id: 'fire-hype',
    categoryHe: 'תגובות',
    labelHe: 'אששש! 🔥',
    captionHe: 'רמה אחרת לגמרי',
    emoji: '🔥',
    secondaryEmoji: '⚡',
    bgClass: 'from-orange-500 via-rose-500 to-amber-500',
    animation: 'bounce',
    keywords: ['אש', 'מטורף', 'fire', 'lit', 'hype', 'היסטרי', 'פצצה'],
  },
  {
    id: 'ad-matai-army',
    categoryHe: 'צבא ותיכון',
    labelHe: 'עד מתי?! 🪖',
    captionHe: 'סופר ימים לשחרור',
    emoji: '🪖',
    secondaryEmoji: '⏳',
    bgClass: 'from-emerald-800 via-green-700 to-lime-700',
    animation: 'wiggle',
    keywords: ['צבא', 'עד מתי', 'פזם', 'חייל', 'טירונות', 'גיוס', 'army', 'idf', 'שחרור'],
  },
  {
    id: 'bagrut-help',
    categoryHe: 'צבא ותיכון',
    labelHe: 'המוח נמס מבגרות',
    captionHe: '5 יח״ל הצילו',
    emoji: '📚',
    secondaryEmoji: '😵‍💫',
    bgClass: 'from-indigo-700 via-blue-700 to-sky-600',
    animation: 'wiggle',
    keywords: ['בגרות', 'תיכון', 'מתמטיקה', 'מבחן', 'לימודים', 'school', 'exam', 'שיעורים'],
  },
  {
    id: 'shabbat-home',
    categoryHe: 'צבא ותיכון',
    labelHe: 'יצאתי שבת! 🚌',
    captionHe: 'סוף סוף הביתה',
    emoji: '🚌',
    secondaryEmoji: '🏠',
    bgClass: 'from-teal-600 via-emerald-600 to-cyan-600',
    animation: 'float',
    keywords: ['שבת', 'יציאות', 'חמשוש', 'הביתה', 'צבא', 'חופש', 'weekend'],
  },
  {
    id: 'popcorn-drama',
    categoryHe: 'הלם',
    labelHe: 'מביא פופקורן 🍿',
    captionHe: 'תמשיכו, אני קורא',
    emoji: '🍿',
    secondaryEmoji: '👀',
    bgClass: 'from-rose-600 via-pink-600 to-amber-500',
    animation: 'wiggle',
    keywords: ['פופקורן', 'דרמה', 'ריב', 'ויכוח', 'popcorn', 'drama', 'tea', 'רכילות'],
  },
  {
    id: 'mind-blown',
    categoryHe: 'הלם',
    labelHe: 'המוח התפוצץ 🤯',
    captionHe: 'לא ראיתי את זה בא',
    emoji: '🤯',
    secondaryEmoji: '💥',
    bgClass: 'from-indigo-600 via-violet-600 to-fuchsia-600',
    animation: 'pulse',
    keywords: ['הלם', 'שוק', 'וואו', 'mindblown', 'wtf', 'omg', 'אמאלה'],
  },
  {
    id: 'cap-sus',
    categoryHe: 'צחוקים',
    labelHe: 'קאפ מוחלט 🧢',
    captionHe: 'אין מצב שזה אמיתי',
    emoji: '🧢',
    secondaryEmoji: '🤨',
    bgClass: 'from-blue-600 via-sky-600 to-indigo-700',
    animation: 'wiggle',
    keywords: ['קאפ', 'שקר', 'חשוד', 'cap', 'sus', 'fake', 'באמת'],
  },
  {
    id: 'clown-moment',
    categoryHe: 'צחוקים',
    labelHe: 'רגע של ליצן 🤡',
    captionHe: 'כשהאמנתי לזה',
    emoji: '🤡',
    secondaryEmoji: '🎪',
    bgClass: 'from-red-500 via-rose-500 to-orange-500',
    animation: 'bounce',
    keywords: ['ליצן', 'פאדיחה', 'clown', 'fail', 'אופס', 'טעות'],
  },
  {
    id: 'gg-gamer',
    categoryHe: 'גיימינג וטק',
    labelHe: 'GG WP! 🎮',
    captionHe: 'ניצחון נקי',
    emoji: '🎮',
    secondaryEmoji: '🏆',
    bgClass: 'from-blue-600 via-indigo-600 to-cyan-600',
    animation: 'float',
    keywords: ['גיימינג', 'ניצחון', 'gg', 'gamer', 'win', 'קלאץ'],
  },
  {
    id: 'salute-respect',
    categoryHe: 'תגובות',
    labelHe: 'כבוד על! 🫡',
    captionHe: 'מצדיע לתגובה הזו',
    emoji: '🫡',
    secondaryEmoji: '👏',
    bgClass: 'from-emerald-600 via-teal-600 to-cyan-600',
    animation: 'bounce',
    keywords: ['כבוד', 'תודה', 'אלוף', 'respect', 'salute', 'מלך', 'מלכה'],
  },
  {
    id: 'rocket-moon',
    categoryHe: 'גיימינג וטק',
    labelHe: 'טסים למעלה 🚀',
    captionHe: 'המראה לירח',
    emoji: '🚀',
    secondaryEmoji: '📈',
    bgClass: 'from-sky-600 via-blue-700 to-indigo-800',
    animation: 'float',
    keywords: ['טיל', 'הצלחה', 'rocket', 'moon', 'הייטק', 'כסף'],
  },
  {
    id: 'party-mazaltov',
    categoryHe: 'אהבה וכבוד',
    labelHe: 'מזל טוב! 🥳',
    captionHe: 'שמחה גדולה בקהילה',
    emoji: '🥳',
    secondaryEmoji: '🎉',
    bgClass: 'from-fuchsia-600 via-purple-600 to-indigo-600',
    animation: 'bounce',
    keywords: ['מזל טוב', 'חגיגה', 'party', 'congrats', 'יומולדת', 'מסיבה'],
  },
  {
    id: 'slay-queen',
    categoryHe: 'אהבה וכבוד',
    labelHe: 'מלכה אמיתית 👑',
    captionHe: 'סטייל מושלם',
    emoji: '👑',
    secondaryEmoji: '💅',
    bgClass: 'from-pink-500 via-rose-500 to-fuchsia-500',
    animation: 'pulse',
    keywords: ['מלכה', 'בנות', 'סטייל', 'queen', 'slay', 'girls', 'מהממת'],
  },
  {
    id: 'pride-love',
    categoryHe: 'אהבה וכבוד',
    labelHe: 'גאווה ואהבה 🏳️‍🌈',
    captionHe: 'אהבה תמיד מנצחת',
    emoji: '🏳️‍🌈',
    secondaryEmoji: '✨',
    bgClass: 'from-rose-500 via-amber-400 to-violet-600',
    animation: 'float',
    keywords: ['גאווה', 'אהבה', 'pride', 'rainbow', 'lgbt', 'קשת'],
  },
  {
    id: 'thailand-vibes',
    categoryHe: 'מסיבות וטיולים',
    labelHe: 'יאללה לתאילנד! 🏝️',
    captionHe: 'ארזתי כפכפים',
    emoji: '🏝️',
    secondaryEmoji: '✈️',
    bgClass: 'from-cyan-500 via-teal-500 to-emerald-600',
    animation: 'float',
    keywords: ['תאילנד', 'טיול', 'חול', 'חופשה', 'travel', 'thailand', 'קופנגן', 'שותפים'],
  },
  {
    id: 'club-night',
    categoryHe: 'מסיבות וטיולים',
    labelHe: 'קורעים ת׳רחבה 🪩',
    captionHe: 'מוצ״ש אש במועדון',
    emoji: '🪩',
    secondaryEmoji: '🎧',
    bgClass: 'from-violet-700 via-fuchsia-600 to-indigo-800',
    animation: 'bounce',
    keywords: ['מועדון', 'מסיבה', 'לילה', 'nightlife', 'club', 'dj', 'ריקוד'],
  },
  {
    id: 'coffee-morning',
    categoryHe: 'תגובות',
    labelHe: 'קפה של בוקר ☕',
    captionHe: 'אל תדברו לפני השלוק',
    emoji: '☕',
    secondaryEmoji: '☀️',
    bgClass: 'from-amber-700 via-orange-600 to-amber-500',
    animation: 'float',
    keywords: ['בוקר', 'קפה', 'עייף', 'coffee', 'morning', 'tired'],
  },
  {
    id: 'heart-support',
    categoryHe: 'אהבה וכבוד',
    labelHe: 'חיבוק ענק 🫶',
    captionHe: 'איתך לאורך כל הדרך',
    emoji: '🫶',
    secondaryEmoji: '❤️',
    bgClass: 'from-rose-500 via-red-500 to-pink-600',
    animation: 'pulse',
    keywords: ['אהבה', 'חיבוק', 'תמיכה', 'love', 'hug', 'heart', 'לב'],
  },
  {
    id: 'money-job',
    categoryHe: 'תגובות',
    labelHe: 'תביא ת׳כסף 💸',
    captionHe: 'משכורת נכנסה!',
    emoji: '💸',
    secondaryEmoji: '🤑',
    bgClass: 'from-emerald-600 via-green-600 to-teal-700',
    animation: 'bounce',
    keywords: ['כסף', 'עבודה', 'משכורת', 'דרושים', 'money', 'job', 'cash'],
  },
  {
    id: 'coding-fix',
    categoryHe: 'גיימינג וטק',
    labelHe: 'עובד בפרודקשן! 💻',
    captionHe: 'אין באגים (בינתיים)',
    emoji: '💻',
    secondaryEmoji: '✅',
    bgClass: 'from-slate-800 via-blue-800 to-emerald-700',
    animation: 'pulse',
    keywords: ['קוד', 'תכנות', 'מחשב', 'הייטק', 'code', 'dev', 'bug'],
  },
  {
    id: 'vibe-music',
    categoryHe: 'מסיבות וטיולים',
    labelHe: 'וייב מטורף 🎧',
    captionHe: 'פלייליסט אש',
    emoji: '🎧',
    secondaryEmoji: '🎵',
    bgClass: 'from-purple-700 via-indigo-700 to-sky-600',
    animation: 'wiggle',
    keywords: ['מוזיקה', 'שיר', 'וייב', 'music', 'vibe', 'dance'],
  },
  {
    id: 'bye-exit',
    categoryHe: 'צחוקים',
    labelHe: 'טוב בייי 👋',
    captionHe: 'פרשתי להיום',
    emoji: '👋',
    secondaryEmoji: '🚪',
    bgClass: 'from-sky-500 via-blue-600 to-violet-600',
    animation: 'wiggle',
    keywords: ['ביי', 'לילה טוב', 'bye', 'cya', 'יצאתי', 'זזתי'],
  },
];

const FAVORITE_GIFS_STORAGE_KEY = 'chatfxp-fav-gifs-v1';

export function loadFavoriteGifIds(): string[] {
  if (typeof window === 'undefined') return ['lol-cry', 'fire-hype', 'popcorn-drama', 'ad-matai-army'];
  try {
    const raw = window.localStorage.getItem(FAVORITE_GIFS_STORAGE_KEY);
    if (!raw) return ['lol-cry', 'fire-hype', 'popcorn-drama', 'ad-matai-army'];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 12)
      : ['lol-cry', 'fire-hype', 'popcorn-drama', 'ad-matai-army'];
  } catch {
    return ['lol-cry', 'fire-hype', 'popcorn-drama', 'ad-matai-army'];
  }
}

export function toggleFavoriteGifId(id: string): string[] {
  const current = loadFavoriteGifIds();
  const next = current.includes(id)
    ? current.filter((x) => x !== id)
    : [id, ...current].slice(0, 12);
  try {
    window.localStorage.setItem(FAVORITE_GIFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  return next;
}

export const LOCAL_MEDIA_STORAGE_KEY = 'chatfxp-local-media';

export function saveLocalPhoto(dataUrl: string): string {
  const token = `local-img:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    const raw = window.localStorage.getItem(LOCAL_MEDIA_STORAGE_KEY);
    const map: Record<string, string> = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const keys = Object.keys(map);
    while (keys.length >= 16) {
      const oldest = keys.shift();
      if (oldest) delete map[oldest];
    }
    map[token] = dataUrl;
    window.localStorage.setItem(LOCAL_MEDIA_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota limits gracefully
  }
  return token;
}

export function resolveLocalImageSrc(imageUrl: string): string {
  if (!imageUrl) return '';
  if (!imageUrl.startsWith('local-img:')) return imageUrl;
  try {
    const raw = window.localStorage.getItem(LOCAL_MEDIA_STORAGE_KEY);
    if (!raw) return '';
    const map = JSON.parse(raw) as Record<string, string>;
    return map[imageUrl] || '';
  } catch {
    return '';
  }
}

export function compressImageFileToDataUrl(file: File, maxW = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode failed'));
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('no canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const YOUTUBE_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[^\s]*)/gi;

export interface YouTubeRef {
  id: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
}

export function extractYouTubeRefs(text: string): YouTubeRef[] {
  if (!text) return [];
  const seen = new Set<string>();
  const refs: YouTubeRef[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(YOUTUBE_URL_REGEX.source, 'gi');
  while ((match = regex.exec(text)) !== null) {
    const id = match[1];
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id) && !seen.has(id)) {
      seen.add(id);
      refs.push({
        id,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      });
    }
    if (refs.length >= 2) break;
  }
  return refs;
}

export interface ParsedRichMedia {
  cleanText: string;
  gifTokens: string[];
  extraPhotos: string[];
  youtubeRefs: YouTubeRef[];
  youtubeMediaRefs: ZeroApiMediaRef[];
  spotifyRefs: ZeroApiMediaRef[];
  tags: string[];
}

export function parseRichMediaContent(rawText: string): ParsedRichMedia {
  if (!rawText) {
    return {
      cleanText: '',
      gifTokens: [],
      extraPhotos: [],
      youtubeRefs: [],
      youtubeMediaRefs: [],
      spotifyRefs: [],
      tags: [],
    };
  }

  const gifTokens: string[] = [];
  const extraPhotos: string[] = [];

  let stripped = rawText.replace(/\[gif:([^\]]+)\]/gi, (_full, val: string) => {
    const clean = val.trim();
    if (clean) gifTokens.push(clean);
    return '';
  });

  stripped = stripped.replace(/\[img:([^\]]+)\]/gi, (_full, val: string) => {
    const clean = val.trim();
    if (clean) extraPhotos.push(clean);
    return '';
  });

  const youtubeRefs = extractYouTubeRefs(stripped);
  const youtubeMediaRefs = extractYouTubeMediaRefs(stripped, 2);
  const spotifyRefs = extractSpotifyRefs(stripped, 2);
  const tagMatches = stripped.match(/#[\u0590-\u05FFa-zA-Z0-9_]+/g) || [];
  const tags = Array.from(new Set(tagMatches.map((m) => m.slice(1))));

  const cleanText = stripped.replace(/\n{3,}/g, '\n\n').trim();

  return {
    cleanText,
    gifTokens: gifTokens.slice(0, 3),
    extraPhotos: extraPhotos.slice(0, 4),
    youtubeRefs,
    youtubeMediaRefs,
    spotifyRefs,
    tags,
  };
}

export function isSafeExternalGifUrl(raw: string): boolean {
  if (raw.startsWith('/api/gifs/card?') && !raw.includes('..') && raw.length <= 420) {
    return true;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
