/**
 * Personalized Hebrew Occasion Engine for chatfxp.com
 *
 * Detects:
 * 1. User Birthday (from profile birthday YYYY-MM-DD / MM-DD)
 * 2. Jewish / Israeli Holidays (computed live from the Hebrew calendar via Intl API)
 * 3. Hebrew Shabbat & Weekend (Friday afternoon through Saturday evening, Israel Time)
 */

export type OccasionType = 'birthday' | 'holiday' | 'shabbat';

export interface ActiveOccasion {
  id: string;
  type: OccasionType;
  badgeHe: string;
  titleHe: string;
  subtitleHe: string;
  accent: 'gold' | 'rose' | 'indigo' | 'emerald';
  emoji: string;
}

const BIRTHDAY_STORAGE_PREFIX = 'chatfxp-user-birthday-v1';

export function loadUserBirthday(uid?: string | null): string {
  if (typeof window === 'undefined') return '';
  try {
    const key = uid ? `${BIRTHDAY_STORAGE_PREFIX}:${uid}` : `${BIRTHDAY_STORAGE_PREFIX}:guest`;
    return window.localStorage.getItem(key) || window.localStorage.getItem(BIRTHDAY_STORAGE_PREFIX) || '';
  } catch {
    return '';
  }
}

export function saveUserBirthday(birthday: string, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = birthday.trim();
    const key = uid ? `${BIRTHDAY_STORAGE_PREFIX}:${uid}` : `${BIRTHDAY_STORAGE_PREFIX}:guest`;
    if (clean) {
      window.localStorage.setItem(key, clean);
      window.localStorage.setItem(BIRTHDAY_STORAGE_PREFIX, clean);
    } else {
      window.localStorage.removeItem(key);
      window.localStorage.removeItem(BIRTHDAY_STORAGE_PREFIX);
    }
  } catch {
    // Ignore storage quota issues
  }
}

interface HebrewDateParts {
  day: number;
  month: string;
  year: number;
}

function getHebrewDateParts(date: Date): HebrewDateParts | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    });
    const parts = fmt.formatToParts(date);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 0);
    const month = (parts.find((p) => p.type === 'month')?.value || '').trim();
    const year = Number(parts.find((p) => p.type === 'year')?.value || 0);
    if (!day || !month) return null;
    return { day, month, year };
  } catch {
    return null;
  }
}

function getIsraelDayHour(date: Date): { weekday: number; hour: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      hour: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour12: false,
      timeZone: 'Asia/Jerusalem',
    }).formatToParts(date);
    const wdStr = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
    const wdMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 12) % 24;
    const month = Number(parts.find((p) => p.type === 'month')?.value || date.getMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value || date.getDate());
    return { weekday: wdMap[wdStr] ?? date.getDay(), hour, month, day };
  } catch {
    return {
      weekday: date.getDay(),
      hour: date.getHours(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }
}

function detectJewishHoliday(date: Date): { key: string; nameHe: string; greetingHe: string; emoji: string } | null {
  const hd = getHebrewDateParts(date);
  if (!hd) return null;
  const m = hd.month.toLowerCase();
  const d = hd.day;

  // Tishri
  if (m.includes('tishr')) {
    if (d === 1 || d === 2) {
      return { key: 'rosh-hashanah', nameHe: 'ראש השנה', greetingHe: 'שנה טובה ומתוקה, מלאה בהתחלות חדשות', emoji: '🍎' };
    }
    if (d === 9 || d === 10) {
      return { key: 'yom-kippur', nameHe: 'יום הכיפורים', greetingHe: 'גמר חתימה טובה וצום קל ומועיל', emoji: '🕊️' };
    }
    if (d >= 15 && d <= 21) {
      return { key: 'sukkot', nameHe: 'חג הסוכות', greetingHe: 'חג סוכות שמח ומועדים לשמחה', emoji: '🌿' };
    }
    if (d === 22) {
      return { key: 'simchat-torah', nameHe: 'שמחת תורה', greetingHe: 'חג שמחת תורה שמח ושפע ברכה', emoji: '✨' };
    }
  }

  // Kislev / Tevet — Hanukkah (25 Kislev through 2/3 Tevet)
  if (m.includes('kisl') && d >= 25) {
    const candle = d - 24;
    return {
      key: `hanukkah-${candle}`,
      nameHe: `חנוכה · נר ${candle}`,
      greetingHe: 'חג אורים שמח! הרבה אור, שמחה וסופגניות טעימות',
      emoji: '🕎',
    };
  }
  if (m.includes('teve') && d <= 2) {
    const candle = 6 + d;
    return {
      key: `hanukkah-tevet-${d}`,
      nameHe: `חנוכה · נר ${Math.min(8, candle)}`,
      greetingHe: 'חג חנוכה שמח ומאיר לכל קהילת chatfxp',
      emoji: '🕎',
    };
  }

  // Shevat — Tu BiShvat
  if (m.includes('shev') && d === 15) {
    return { key: 'tu-bishvat', nameHe: 'ט״ו בשבט', greetingHe: 'חג אילנות שמח ופורח', emoji: '🌱' };
  }

  // Adar / Adar II — Purim
  if ((m.includes('adar ii') || (m === 'adar' || m.includes('adar'))) && (d === 14 || d === 15)) {
    return { key: 'purim', nameHe: 'חג הפורים', greetingHe: 'חג פורים שמח ומבדח! עדלאידע של מצב רוח טוב', emoji: '🎭' };
  }

  // Nisan — Passover
  if (m.includes('nisa') && d >= 14 && d <= 21) {
    return { key: 'passover', nameHe: 'חג הפסח', greetingHe: 'חג פסח כשר, שמח ומלא באביב וחירות', emoji: '🌸' };
  }

  // Iyyar — Yom HaAtzmaut & Lag BaOmer
  if (m.includes('iyy') || m.includes('iyar')) {
    if (d === 5) {
      return { key: 'independence', nameHe: 'יום העצמאות', greetingHe: 'חג עצמאות שמח לישראל!', emoji: '🇮🇱' };
    }
    if (d === 18) {
      return { key: 'lag-baomer', nameHe: 'ל״ג בעומר', greetingHe: 'ל״ג בעומר שמח וחם', emoji: '🔥' };
    }
  }

  // Sivan — Shavuot
  if (m.includes('siva') && (d === 5 || d === 6)) {
    return { key: 'shavuot', nameHe: 'חג השבועות', greetingHe: 'חג שבועות שמח וחגיגי', emoji: '🌾' };
  }

  // Av — Tu B'Av
  if (m === 'av' && d === 15) {
    return { key: 'tu-bav', nameHe: 'ט״ו באב', greetingHe: 'חג אהבה שמח ומלא ברגעים יפים', emoji: '💛' };
  }

  return null;
}

export function isBirthdayToday(birthday: string | null | undefined, now: Date = new Date()): boolean {
  if (!birthday) return false;
  const trimmed = birthday.trim();
  // Supports YYYY-MM-DD or MM-DD
  const parts = trimmed.split('-').map((n) => Number(n));
  let bMonth = 0;
  let bDay = 0;
  if (parts.length === 3) {
    bMonth = parts[1];
    bDay = parts[2];
  } else if (parts.length === 2) {
    bMonth = parts[0];
    bDay = parts[1];
  }
  if (!bMonth || !bDay) return false;
  const { month, day } = getIsraelDayHour(now);
  return bMonth === month && bDay === day;
}

export function buildPersonalizedOccasion(options: {
  displayName?: string | null;
  birthday?: string | null;
  now?: Date;
  forcePreview?: OccasionType | null;
}): ActiveOccasion | null {
  const now = options.now || new Date();
  const cleanName = (options.displayName || '').trim().split(/\s+/)[0] || '';
  const nameSuffix = cleanName ? `, ${cleanName}` : '';
  const dateKey = now.toISOString().slice(0, 10);

  // 1. User Birthday (highest priority)
  if (options.forcePreview === 'birthday' || isBirthdayToday(options.birthday, now)) {
    return {
      id: `birthday-${dateKey}-${cleanName || 'member'}`,
      type: 'birthday',
      badgeHe: 'יום הולדת שמח',
      titleHe: `מזל טוב ויום הולדת שמח${nameSuffix}!`,
      subtitleHe: 'כל קהילת chatfxp.com מאחלת לך שנה מדהימה, בריאות, הצלחה ורק רגעים שמחים.',
      accent: 'rose',
      emoji: '🎂',
    };
  }

  // 2. Jewish / Israeli Holiday
  const holiday = detectJewishHoliday(now);
  if (options.forcePreview === 'holiday' || holiday) {
    const activeHoliday = holiday || {
      key: 'preview-holiday',
      nameHe: 'חג שמח בישראל',
      greetingHe: 'חג שמח, חמים ומואר לכל חברי הקהילה',
      emoji: '✨',
    };
    return {
      id: `holiday-${activeHoliday.key}-${dateKey}`,
      type: 'holiday',
      badgeHe: activeHoliday.nameHe,
      titleHe: `חג שמח${nameSuffix}!`,
      subtitleHe: activeHoliday.greetingHe,
      accent: 'indigo',
      emoji: activeHoliday.emoji,
    };
  }

  // 3. Weekend / Entering Hebrew Shabbat (Friday from 12:00 through Saturday 20:30 Israel time)
  const { weekday, hour } = getIsraelDayHour(now);
  const isShabbatWindow =
    (weekday === 5 && hour >= 12) || (weekday === 6 && hour <= 20);
  if (options.forcePreview === 'shabbat' || isShabbatWindow) {
    const isFriday = weekday === 5;
    return {
      id: `shabbat-${dateKey}`,
      type: 'shabbat',
      badgeHe: isFriday ? 'כניסת שבת · סופ״ש' : 'שבת שלום',
      titleHe: `שבת שלום ומבורך${nameSuffix}`,
      subtitleHe: isFriday
        ? 'השבת נכנסת — שתהיה שבת רגועה, חמימה ומלאה באור עם המשפחה והחברים.'
        : 'שבת נעימה ושקטה! מוזמנים ליהנות ממוזיקה, פודקאסטים ושיחות טובות בקהילה.',
      accent: 'gold',
      emoji: '🕯️',
    };
  }

  return null;
}
