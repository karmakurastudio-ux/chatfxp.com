/**
 * Client-side Hebrew + Gregorian Holiday Calendar Engine for chatfxp.com
 * Uses the built-in browser `Intl.DateTimeFormat('en-u-ca-hebrew')` calendar
 * so Rosh Hashanah, Hanukkah, Purim, and Israel Independence Day resolve accurately
 * every year with zero external libraries or backend calls.
 */

export type HolidaySkinId =
  | 'christmas_winter'
  | 'halloween_midnight'
  | 'hanukkah_lights'
  | 'purim_carnival'
  | 'independence_day'
  | 'rosh_hashanah'
  | 'summer_beach';

export interface ActiveHolidayMatch {
  skinId: HolidaySkinId;
  key: string;
  greetingHe: string;
  eventLabelHe: string;
}

interface HebrewDateParts {
  year: number;
  month: string; // normalized lowercase e.g. 'tishri', 'kislev', 'tevet', 'adar', 'iyar'
  day: number;
}

function getHebrewDateParts(date: Date): HebrewDateParts | null {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const dayStr = parts.find((p) => p.type === 'day')?.value;
    const monthStr = parts.find((p) => p.type === 'month')?.value;
    const yearStr = parts.find((p) => p.type === 'year')?.value;
    const day = dayStr ? Number.parseInt(dayStr, 10) : NaN;
    const year = yearStr ? Number.parseInt(yearStr, 10) : NaN;
    if (!Number.isFinite(day) || !monthStr) return null;
    return {
      year: Number.isFinite(year) ? year : date.getFullYear() + 3760,
      month: monthStr.toLowerCase().trim(),
      day,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the active seasonal/holiday skin for a given Date.
 * Priority: Specific Israeli/Jewish & global holidays first, then Summer Festival season.
 */
export function detectActiveHolidaySkin(now: Date = new Date()): ActiveHolidayMatch | null {
  const gYear = now.getFullYear();
  const gMonth = now.getMonth() + 1; // 1..12
  const gDay = now.getDate(); // 1..31
  const heb = getHebrewDateParts(now);

  // 1. Rosh Hashanah: 29 Elul – 3 Tishrei
  if (heb) {
    const isRoshHashanah =
      (heb.month.includes('elul') && heb.day >= 29) ||
      ((heb.month.includes('tishri') || heb.month.includes('tishrei')) && heb.day >= 1 && heb.day <= 3);
    if (isRoshHashanah) {
      return {
        skinId: 'rosh_hashanah',
        key: `rosh_hashanah_${heb.year}`,
        greetingHe: 'שנה טובה ומתוקה! האתר התלבש בדבש ורימון לכבוד ראש השנה',
        eventLabelHe: 'ראש השנה',
      };
    }

    // 2. Purim: 12–16 Adar (prefer Adar II in leap years, or Adar in regular years)
    const isPurimMonth =
      heb.month === 'adar ii' ||
      heb.month === 'adar b' ||
      heb.month === 'adar' ||
      (heb.month.includes('adar') && !heb.month.includes('i') && !heb.month.includes('a'));
    if (isPurimMonth && heb.day >= 12 && heb.day <= 16) {
      return {
        skinId: 'purim_carnival',
        key: `purim_${heb.year}`,
        greetingHe: 'חג פורים שמח! נכנסנו לאווירת קרנבל ומסכות',
        eventLabelHe: 'פורים',
      };
    }

    // 3. Israel Independence Day: 4–6 Iyar
    if ((heb.month.includes('iyar') || heb.month.includes('iyyar')) && heb.day >= 4 && heb.day <= 6) {
      return {
        skinId: 'independence_day',
        key: `independence_${heb.year}`,
        greetingHe: 'חג עצמאות שמח! האתר לובש כחול-לבן וזיקוקים',
        eventLabelHe: 'יום העצמאות',
      };
    }

    // 4. Hanukkah: 24 Kislev – 3 Tevet
    const isHanukkah =
      (heb.month.includes('kislev') && heb.day >= 24) ||
      ((heb.month.includes('tevet') || heb.month.includes('tebet')) && heb.day <= 3);
    // Note: if Dec 24–26 overlaps Hanukkah & Christmas, Hanukkah takes priority on 25 Kislev–2 Tevet,
    // except Dec 25 evening / winter wonderland users can switch with 1 click in Skin Studio.
    if (isHanukkah && !(gMonth === 12 && gDay === 25)) {
      return {
        skinId: 'hanukkah_lights',
        key: `hanukkah_${heb.year}`,
        greetingHe: 'חג אורים שמח! הדלקנו את נורות הספיר והזהב לכבוד חנוכה',
        eventLabelHe: 'חנוכה',
      };
    }
  }

  // 5. Halloween: Oct 25 – Nov 1
  if ((gMonth === 10 && gDay >= 25) || (gMonth === 11 && gDay === 1)) {
    return {
      skinId: 'halloween_midnight',
      key: `halloween_${gYear}`,
      greetingHe: 'ערב מסתורי וכיפי! האתר התלבש בדלעות זוהרות לכבוד ליל כל הקדושים',
      eventLabelHe: 'ליל כל הקדושים',
    };
  }

  // 6. Christmas & Winter Wonderland: Dec 20 – Jan 2
  if ((gMonth === 12 && gDay >= 20) || (gMonth === 1 && gDay <= 2)) {
    return {
      skinId: 'christmas_winter',
      key: `winter_magic_${gMonth === 1 ? gYear - 1 : gYear}`,
      greetingHe: 'חורף קסום וחגיגי! הלוגו חבש כובע סנטה ושרשרת האורות נדלקה',
      eventLabelHe: 'קסם חורף וחג המולד',
    };
  }

  // 7. Peak Summer Tropical Festival: Jul 1 – Aug 31
  if (gMonth === 7 || gMonth === 8) {
    return {
      skinId: 'summer_beach',
      key: `summer_fest_${gYear}`,
      greetingHe: 'אווירת קיץ ופסטיבל טרופי! הלגונה והפנסים דלוקים ברקע',
      eventLabelHe: 'פסטיבל קיץ',
    };
  }

  return null;
}
