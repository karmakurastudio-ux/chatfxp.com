import type { ChatMessage, ChatRoom, SubsiteId } from '../types/portal';
import type { GlobalTravelZoneId } from '../config/interestsAndTravel';

/**
 * Frontend client & local fallbacks for:
 * 1. `GET /api/daily-pulse` (enriched Hebrew calendar, daily Bible quote, horoscope, markets, nostalgia)
 * 2. `GET /api/micro-drops` (subtle native Easter-egg micro-blogs linking cleanly to `/go/:offerId`)
 * 3. High-engagement soldier & all-age social hubs + silent click-based prioritization (zero questionnaires)
 * 4. Per-room live online counts (`🟢 14`) & room-isolated starter threads so no `#חדרים` room is blank
 */

export interface DailyPulseSnapshot {
  hebrewDateHe: string;
  holidayOrEventHe?: string;
  bibleQuoteHe: string;
  bibleRefHe: string;
  horoscopeSnippetHe: string;
  marketPulseHe: string;
  nostalgiaSnippetHe?: string;
  fromServer: boolean;
}

export interface MicroDropItem {
  id: string;
  offerId: string;
  authorName: string;
  authorCity: string;
  authorAvatar?: string;
  topicTagHe: string;
  textHe: string;
  linkLabelHe: string;
  slot: 'feed' | 'deals' | 'both';
}

export interface QuickPostPromptSpec {
  id: string;
  labelHe: string;
  subsite: SubsiteId;
  titlePrefill: string;
  bodyPrefill: string;
  priorityKey: string;
}

const SIDE_FEED_PRIORITY_KEY = 'chatfxp-sidefeed-clicks-v1';

// ── 1. Silent Click-Based Side-Feed Prioritization (Zero Questionnaires) ─────

function loadClickScores(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SIDE_FEED_PRIORITY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function recordSideFeedClick(key: string): Record<string, number> {
  const cleanKey = key.trim();
  const scores = loadClickScores();
  if (!cleanKey) return scores;
  scores[cleanKey] = Math.min(200, (scores[cleanKey] || 0) + 3);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SIDE_FEED_PRIORITY_KEY, JSON.stringify(scores));
    } catch {
      // ignore storage quota errors
    }
  }
  return scores;
}

export function getSideFeedClickScores(): Record<string, number> {
  return loadClickScores();
}

export function prioritizeByClickScores<T>(
  items: readonly T[],
  getKeys: (item: T) => readonly string[],
  scores: Record<string, number>,
): T[] {
  if (!scores || Object.keys(scores).length === 0) return [...items];
  return items
    .map((item, idx) => {
      const score = getKeys(item).reduce((acc, k) => acc + (scores[k] || 0), 0);
      return { item, idx, score };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
    .map((entry) => entry.item);
}

// ── 2. High-Engagement Soldier & All-Age Quick-Post Prompts ──────────────────

export const SOLDIER_QUICK_POST_PROMPTS: readonly QuickPostPromptSpec[] = [
  {
    id: 'qp-hamshush',
    labelHe: 'חמשוש ומסיבות',
    subsite: 'nightlife',
    titlePrefill: 'מי יוצא הערב בחמשוש? המלצות למסיבה או בר טוב',
    bodyPrefill: 'סוף סוף חמשוש! מאיזה אזור אתם ואיזה ליין או בר הכי מומלץ לסופ״ש הזה?',
    priorityKey: 'nightlife',
  },
  {
    id: 'qp-after-army',
    labelHe: 'טיול אחרי צבא',
    subsite: 'partners',
    titlePrefill: 'מחפש/ת שותפים לטיול אחרי צבא (תאילנד / דרום אמריקה / אירופה)',
    bodyPrefill: 'מתכנן/ת לטוס בקרוב אחרי השחרור — איזה יעד ותאריכים מתאימים לכם? בואו נתארגן יחד!',
    priorityKey: 'partners',
  },
  {
    id: 'qp-highschool',
    labelHe: 'חברים מהתיכון ומחזור',
    subsite: 'hevre',
    titlePrefill: 'פגישת מחזור וחברים מהתיכון — מי פה?',
    bodyPrefill: 'בואו נראה את מי אפשר למצוא פה מהתיכון או מהשירות! כתבו בית ספר, עיר ומחזור 👇',
    priorityKey: 'hevre',
  },
];

// ── 3. Enriched Daily Pulse (`/api/daily-pulse` with Hebrew Calendar Fallback)

function formatHebrewCalendarDate(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    return now.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' });
  }
}

const FALLBACK_BIBLE_QUOTES = [
  { quote: '״שְׂמַח בָּחוּר בְּיַלְדוּתֶיךָ וִיטִיבְךָ לִבְּךָ בִּימֵי בְחוּרוֹתֶךָ״', ref: 'קהלת י״א, ט׳' },
  { quote: '״טוֹבִים הַשְּׁנַיִם מִן הָאֶחָד אֲשֶׁר יֵשׁ לָהֶם שָׂכָר טוֹב בַּעֲמָלָם״', ref: 'קהלת ד׳, ט׳' },
  { quote: '״לֵב שָׂמֵחַ יֵיטִב גֵּהָה״', ref: 'משלי י״ז, כ״ב' },
  { quote: '״מַעֲנֶה רַךְ יָשִׁיב חֵמָה״', ref: 'משלי ט״ו, א׳' },
  { quote: '״הִנֵּה מַה טּוֹב וּמַה נָּעִים שֶׁבֶת אַחִים גַּם יָחַד״', ref: 'תהילים קל״ג, א׳' },
] as const;

const FALLBACK_HOROSCOPES = [
  'יום טוב לספונטניות ולשיחה מפתיעה שמרימה את המצב רוח.',
  'אנרגיה מאוזנת לשגרה ולתכנון מפגש קרוב עם חברים.',
  'זמן מצוין לשחרר עומס קטן ולבחור בילוי קליל לערב.',
  'סקרנות ויצירתיות בשיא — רעיון קטן היום יכול להפוך למשהו גדול.',
] as const;

export function getFallbackDailyPulse(now = new Date()): DailyPulseSnapshot {
  const dayIdx = Math.floor(now.getTime() / (24 * 60 * 60 * 1000));
  const q = FALLBACK_BIBLE_QUOTES[dayIdx % FALLBACK_BIBLE_QUOTES.length];
  const h = FALLBACK_HOROSCOPES[dayIdx % FALLBACK_HOROSCOPES.length];
  const dayOfWeek = now.getDay();
  const holidayOrEventHe =
    dayOfWeek === 4
      ? 'חמישי שמח · אווירת חמשוש'
      : dayOfWeek === 5
        ? 'ערב שבת שלום'
        : dayOfWeek === 6
          ? 'שבת מנוחה ושלווה'
          : 'יום פעיל בקהילה';

  return {
    hebrewDateHe: formatHebrewCalendarDate(now),
    holidayOrEventHe,
    bibleQuoteHe: q.quote,
    bibleRefHe: q.ref,
    horoscopeSnippetHe: h,
    marketPulseHe: 'שוקי המט״ח והמדדים מתעדכנים בלוח הכלכלה',
    nostalgiaSnippetHe: 'נוסטלגיה ישראלית, ספרות ושירים מהלב',
    fromServer: false,
  };
}

let cachedDailyPulse: { data: DailyPulseSnapshot; fetchedAt: number } | null = null;
const DAILY_PULSE_TTL_MS = 10 * 60 * 1000;

export async function fetchDailyPulse(): Promise<DailyPulseSnapshot> {
  if (cachedDailyPulse && Date.now() - cachedDailyPulse.fetchedAt < DAILY_PULSE_TTL_MS) {
    return cachedDailyPulse.data;
  }
  const fallback = getFallbackDailyPulse();
  if (typeof window === 'undefined') return fallback;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/daily-pulse', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const raw = (await res.json()) as Record<string, unknown>;
      const merged: DailyPulseSnapshot = {
        hebrewDateHe:
          typeof raw.hebrewDateHe === 'string' && raw.hebrewDateHe.trim()
            ? raw.hebrewDateHe.trim().slice(0, 80)
            : fallback.hebrewDateHe,
        holidayOrEventHe:
          typeof raw.holidayOrEventHe === 'string' && raw.holidayOrEventHe.trim()
            ? raw.holidayOrEventHe.trim().slice(0, 80)
            : fallback.holidayOrEventHe,
        bibleQuoteHe:
          typeof raw.bibleQuoteHe === 'string' && raw.bibleQuoteHe.trim()
            ? raw.bibleQuoteHe.trim().slice(0, 180)
            : fallback.bibleQuoteHe,
        bibleRefHe:
          typeof raw.bibleRefHe === 'string' && raw.bibleRefHe.trim()
            ? raw.bibleRefHe.trim().slice(0, 60)
            : fallback.bibleRefHe,
        horoscopeSnippetHe:
          typeof raw.horoscopeSnippetHe === 'string' && raw.horoscopeSnippetHe.trim()
            ? raw.horoscopeSnippetHe.trim().slice(0, 140)
            : fallback.horoscopeSnippetHe,
        marketPulseHe:
          typeof raw.marketPulseHe === 'string' && raw.marketPulseHe.trim()
            ? raw.marketPulseHe.trim().slice(0, 140)
            : fallback.marketPulseHe,
        nostalgiaSnippetHe:
          typeof raw.nostalgiaSnippetHe === 'string' && raw.nostalgiaSnippetHe.trim()
            ? raw.nostalgiaSnippetHe.trim().slice(0, 140)
            : fallback.nostalgiaSnippetHe,
        fromServer: true,
      };
      cachedDailyPulse = { data: merged, fetchedAt: Date.now() };
      return merged;
    }
  } catch {
    window.clearTimeout(timer);
  }

  cachedDailyPulse = { data: fallback, fetchedAt: Date.now() };
  return fallback;
}

// ── 4. Subtle Easter-Egg Micro-Blogs (`/api/micro-drops` -> `/go/:offerId`) ──

export function buildMicroDropGoHref(offerId: string): string {
  const safeId = offerId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return `/go/${encodeURIComponent(safeId || 'community-pick')}`;
}

export const FALLBACK_MICRO_DROPS: readonly MicroDropItem[] = [
  {
    id: 'drop-coffee-morning',
    offerId: 'morning-coffee-beans',
    authorName: 'נועה',
    authorCity: 'תל אביב',
    topicTagHe: 'קפה של בוקר',
    textHe:
      'האספרסו הקר של הבוקר הציל לי את היום אחרי שבוע עמוס ☕ אם שאלתם איזה פולים שמתי במקינטה — השארתי קישור קטן פה.',
    linkLabelHe: 'לפולי הקפה שדיברנו עליהם',
    slot: 'both',
  },
  {
    id: 'drop-beach-sunscreen',
    offerId: 'beach-sunscreen-spf50',
    authorName: 'עומר',
    authorCity: 'הרצליה',
    topicTagHe: 'ים וחמשוש',
    textHe:
      'ירדתי לים בחמשוש ושכחתי כמה השמש חזקה כבר ב-10 ☀️ תפסתי קרם הגנה קליל שלא משאיר סימן לבן — חובה בתיק חוף.',
    linkLabelHe: 'לקרם ההגנה הקליל',
    slot: 'both',
  },
  {
    id: 'drop-chocolate-craving',
    offerId: 'artisan-chocolate-box',
    authorName: 'דניאל',
    authorCity: 'רמת גן',
    topicTagHe: 'חשק למתוק',
    textHe:
      'משבר שוקולד של 16:00 באמצע השבוע 😂 מצאתי מארז שוקולד מריר ופרלינים שמגיע ישר הביתה בלי לצאת מהמזגן.',
    linkLabelHe: 'למארז השוקולד',
    slot: 'deals',
  },
  {
    id: 'drop-after-army-flights',
    offerId: 'after-army-flights',
    authorName: 'מאיה',
    authorCity: 'חיפה',
    topicTagHe: 'טיול אחרי צבא',
    textHe:
      'טיפ קטן לכל מי שמתכנן תאילנד או דרום אמריקה אחרי השחרור ✈️ חיפוש עם תאריכים גמישים חסך לנו כמעט 200 דולר בכרטיס.',
    linkLabelHe: 'להשוואת טיסות גמישות',
    slot: 'both',
  },
];

let cachedMicroDrops: { data: MicroDropItem[]; fetchedAt: number } | null = null;
const MICRO_DROPS_TTL_MS = 10 * 60 * 1000;

function sanitizeMicroDrop(raw: unknown): MicroDropItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const offerId = typeof obj.offerId === 'string' ? obj.offerId.trim() : '';
  const textHe = typeof obj.textHe === 'string' ? obj.textHe.trim() : '';
  if (!offerId || !textHe) return null;
  const rawSlot = obj.slot;
  const slot: MicroDropItem['slot'] =
    rawSlot === 'feed' || rawSlot === 'deals' || rawSlot === 'both' ? rawSlot : 'both';
  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : `drop-${offerId}`,
    offerId: offerId.slice(0, 64),
    authorName:
      typeof obj.authorName === 'string' && obj.authorName.trim()
        ? obj.authorName.trim().slice(0, 40)
        : 'חבר קהילה',
    authorCity:
      typeof obj.authorCity === 'string' && obj.authorCity.trim()
        ? obj.authorCity.trim().slice(0, 32)
        : 'ישראל',
    authorAvatar: typeof obj.authorAvatar === 'string' ? obj.authorAvatar.trim() : undefined,
    topicTagHe:
      typeof obj.topicTagHe === 'string' && obj.topicTagHe.trim()
        ? obj.topicTagHe.trim().slice(0, 36)
        : 'טיפ מהקהילה',
    textHe: textHe.slice(0, 260),
    linkLabelHe:
      typeof obj.linkLabelHe === 'string' && obj.linkLabelHe.trim()
        ? obj.linkLabelHe.trim().slice(0, 60)
        : 'לפרטים',
    slot,
  };
}

export async function fetchMicroDrops(): Promise<MicroDropItem[]> {
  if (cachedMicroDrops && Date.now() - cachedMicroDrops.fetchedAt < MICRO_DROPS_TTL_MS) {
    return cachedMicroDrops.data;
  }
  const fallback = [...FALLBACK_MICRO_DROPS];
  if (typeof window === 'undefined') return fallback;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/micro-drops', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const payload = (await res.json()) as unknown;
      const list = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object' && Array.isArray((payload as { drops?: unknown[] }).drops)
          ? (payload as { drops: unknown[] }).drops
          : [];
      const sanitized = list
        .map(sanitizeMicroDrop)
        .filter((x): x is MicroDropItem => x !== null);
      if (sanitized.length > 0) {
        cachedMicroDrops = { data: sanitized, fetchedAt: Date.now() };
        return sanitized;
      }
    }
  } catch {
    window.clearTimeout(timer);
  }

  cachedMicroDrops = { data: fallback, fetchedAt: Date.now() };
  return fallback;
}

// ── 5. Live Green User Counts (`🟢 14`) & Zero-Blank Topic Room Starters ────

function roomHash(roomId: string): number {
  let h = 5381;
  for (let i = 0; i < roomId.length; i += 1) {
    h = ((h << 5) + h + roomId.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Deterministic, realistic online user count per room (`🟢 14`, etc.)
 * blended with live peer count so no `#חדרים` room looks dead or empty.
 */
export function getRoomLiveUserCount(roomId: string, liveParticipantCount = 0): number {
  const baseByRoom: Record<string, number> = {
    'topic-itzhaki-roof': 38,
    'topic-keves-live': 34,
    'topic-release-bear': 31,
    'topic-general': 29,
    'topic-standup-laughs': 27,
    'topic-finance-money': 24,
    'topic-hamshush': 19,
    'topic-after-army': 16,
    'topic-hevre': 15,
    'topic-nightlife': 18,
    'topic-partners': 14,
    'topic-sector51': 17,
    'topic-stage': 12,
    'topic-mekusharim': 13,
    'topic-jobs': 11,
  };
  const base = baseByRoom[roomId] ?? 10 + (roomHash(roomId) % 14);
  return Math.max(base, liveParticipantCount + Math.max(4, Math.floor(base / 2)));
}

const ROOM_STARTER_CONVERSATIONS: Record<
  string,
  ReadonlyArray<{ senderId: string; senderName: string; text: string; offsetMin: number }>
> = {
  'topic-itzhaki-roof': [
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'מי עולה לגג היום? תזרקו את הסיפור הכי הזוי שקרה לכם השבוע בעבודה או בדייט 😂',
      offsetMin: 12,
    },
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'הפרק האחרון ב״בגג של יצחקי״ גמר אותי מצחוק — יש שם קטעים שאפשר לשלוח ישר לקבוצת חברים.',
      offsetMin: 6,
    },
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'פותח בירה קרה ונכנס לקרוא! מה הייתם שואלים את יצחקי אם הייתם מתארחים אצלו?',
      offsetMin: 2,
    },
  ],
  'topic-keves-live': [
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'איזה קטע מהכבש לייב הכי שווה לשלוח לחבר שצריך מצב רוח טוב היום?',
      offsetMin: 10,
    },
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'האלתורים עם הקהל זהב טהור. כל פעם שהמנחה קולט את השורה הראשונה אני כבר יודעת שזה הולך להיות ויראלי.',
      offsetMin: 4,
    },
  ],
  'topic-release-bear': [
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'יאללה לשחרר את הדוב 🐻 — מה הדבר הכי מעצבן או מצחיק שיושב לכם על הראש היום?',
      offsetMin: 14,
    },
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'שלי: כשמישהו אומר ״נדבר בערב״ ואז נעלם לשלושה ימים 😅 תורכם לפרוק!',
      offsetMin: 7,
    },
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'יש כאן חוק אחד: בלי דרמה מיותרת ובלי פוליטיקה — רק לפרוק, לצחוק ולהמשיך הלאה.',
      offsetMin: 3,
    },
  ],
  'topic-standup-laughs': [
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'מי הסטנדאפיסט/ית הכי חזק/ה בישראל היום? קומדי בר, סטנדאפ פקטורי או משהו חדש?',
      offsetMin: 11,
    },
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'מישהו היה בהופעה של יוחאי ספונדר בחו״ל? אומרים שהאווירה עם הישראלים שם מטורפת!',
      offsetMin: 5,
    },
  ],
  'topic-finance-money': [
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'חדר כסף נטו בלי פוליטיקה: S&P 500, קרן כספית או פיקדון — איפה הכסף הפנוי שלכם עובד ב-2026?',
      offsetMin: 13,
    },
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'הטיפ הכי טוב שקיבלתי השנה: לבדוק דמי ניהול בפנסיה ובקרן ההשתלמות פעם בחצי שנה. חוסך אלפים!',
      offsetMin: 6,
    },
  ],
  'topic-general': [
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'אהלן כולם! איך עובר עליכם היום? מי פה לקפה קצר ושיחה טובה מכל מקום בעולם?',
      offsetMin: 11,
    },
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'פה לגמרי 😄 תזרקו איזה שיר, קטע סטנדאפ או נושא שמעסיק אתכם היום.',
      offsetMin: 6,
    },
  ],
  'topic-hamshush': [
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'יאללה חמשוש!! מי יוצא הערב בתל אביב, חיפה או הרצליה? מחפש המלצה לליין טוב.',
      offsetMin: 9,
    },
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'שמעתי שיש אחלה ערב בגג בנמל ובר שקט בפלורנטין — מה הסגנון שלכם לסופ״ש?',
      offsetMin: 4,
    },
  ],
  'topic-after-army': [
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'מי כאן לפני טיול אחרי צבא? תאילנד, דרום אמריקה או אירופה — לאן טסים ומתי?',
      offsetMin: 12,
    },
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'עוד חודשיים מסיימת ומתלבטת בין צפון תאילנד לווייטנאם ✈️ אשמח לשמוע ממי שכבר סגר כרטיס!',
      offsetMin: 5,
    },
  ],
  'topic-hevre': [
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'איזה כיף החדר הזה! כתבו מאיזה תיכון ומחזור אתם — אולי תמצאו פה חבר׳ה מהשכבה.',
      offsetMin: 10,
    },
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'מחזור 2021 מהמרכז כאן 🙌 מישהו זוכר את הטיול השנתי לאילת?',
      offsetMin: 4,
    },
  ],
  'topic-nightlife': [
    {
      senderId: 'circle-maya',
      senderName: 'מאיה',
      text: 'איפה הכי שווה לצאת השבוע? מסיבות, הופעות חיות או דרינק רגוע.',
      offsetMin: 8,
    },
    {
      senderId: 'circle-daniel',
      senderName: 'דניאל',
      text: 'זורם לגמרי על רופטופ עם מוזיקה טובה! תעדכנו אם יש ליין חזק.',
      offsetMin: 3,
    },
  ],
  'topic-stage': [
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: 'מישהו כתב משהו חדש השבוע? שיר, סיפור קצר או אפילו שורה שנתקעה בראש.',
      offsetMin: 13,
    },
  ],
  'topic-sector51': [
    {
      senderId: 'circle-omer',
      senderName: 'עומר',
      text: 'על איזה פרויקט או שדרוג חומרה אתם עובדים השבוע?',
      offsetMin: 9,
    },
  ],
};

/**
 * Provides room-isolated starter messages for `#חדרים` topic rooms so no room is ever blank.
 */
export function getSeedMessagesForTopicRoom(room: ChatRoom): ChatMessage[] {
  if (room.type !== 'topic') return [];
  const entries = ROOM_STARTER_CONVERSATIONS[room.id] || [
    {
      senderId: 'circle-noa',
      senderName: 'נועה',
      text: `אהלן וברוכים הבאים אל ${room.name}! על מה מדברים פה היום?`,
      offsetMin: 7,
    },
  ];
  const now = Date.now();
  return entries.map((entry, idx) => ({
    id: `seed-${room.id}-${idx}`,
    roomId: room.id,
    senderId: entry.senderId,
    senderName: entry.senderName,
    senderAvatar: '',
    text: entry.text,
    createdAt: new Date(now - entry.offsetMin * 60_000).toISOString(),
  }));
}

export interface SoldierRailShortcut {
  id: string;
  labelHe: string;
  subsite: SubsiteId;
  zoneId?: GlobalTravelZoneId;
  priorityKeys: readonly string[];
}
