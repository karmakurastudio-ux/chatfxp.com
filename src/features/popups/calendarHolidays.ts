export type CalendarHolidayCategory = 'jewish' | 'global';

export interface CalendarHoliday {
  id: string;
  category: CalendarHolidayCategory;
  nameHe: string;
  nameEn: string;
  /** iOS-style indicator dot color */
  dotColor: string;
}

const JEWISH_DOT_COLOR = '#007aff';
const GLOBAL_DOT_COLOR = '#ff9500';

interface HebrewParts {
  month: string;
  day: number;
}

const hebrewFormatter = (() => {
  try {
    return new Intl.DateTimeFormat('en-US-u-ca-hebrew', {
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return null;
  }
})();

function getHebrewPartsUtc(year: number, monthIndex: number, day: number): HebrewParts | null {
  if (!hebrewFormatter) return null;
  try {
    const d = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
    const parts = hebrewFormatter.formatToParts(d);
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const dayNum = Number(parts.find((p) => p.type === 'day')?.value);
    if (!month || !Number.isFinite(dayNum)) return null;
    return { month, day: dayNum };
  } catch {
    return null;
  }
}

function getHanukkahDayNumber(year: number, monthIndex: number, day: number): number | null {
  const targetUtc = Date.UTC(year, monthIndex, day, 12, 0, 0);
  for (let offset = 0; offset < 8; offset += 1) {
    const probe = new Date(targetUtc - offset * 86_400_000);
    const hp = getHebrewPartsUtc(probe.getUTCFullYear(), probe.getUTCMonth(), probe.getUTCDate());
    if (hp && hp.month === 'Kislev' && hp.day === 25) {
      return offset + 1;
    }
  }
  return null;
}

function isUsThanksgiving(year: number, monthIndex: number, day: number): boolean {
  if (monthIndex !== 10) return false; // November
  const wd = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0)).getUTCDay();
  return wd === 4 && Math.floor((day - 1) / 7) === 3; // 4th Thursday
}

export function getHolidaysForGregorianDate(
  year: number,
  monthIndex: number,
  day: number,
  isIsraelLocale = true,
): CalendarHoliday[] {
  const holidays: CalendarHoliday[] = [];

  // --- Jewish holidays (via exact Intl Hebrew calendar conversion) ---
  const hp = getHebrewPartsUtc(year, monthIndex, day);
  if (hp) {
    if (hp.month === 'Tishri' && (hp.day === 1 || hp.day === 2)) {
      holidays.push({
        id: 'rosh-hashanah',
        category: 'jewish',
        nameHe: hp.day === 1 ? 'ראש השנה (יום א׳)' : 'ראש השנה (יום ב׳)',
        nameEn: hp.day === 1 ? 'Rosh Hashanah (Day 1)' : 'Rosh Hashanah (Day 2)',
        dotColor: JEWISH_DOT_COLOR,
      });
    } else if (hp.month === 'Tishri' && hp.day === 10) {
      holidays.push({
        id: 'yom-kippur',
        category: 'jewish',
        nameHe: 'יום כיפור',
        nameEn: 'Yom Kippur',
        dotColor: JEWISH_DOT_COLOR,
      });
    } else if (hp.month === 'Tishri' && hp.day >= 15 && hp.day <= 21) {
      const dayNum = hp.day - 14;
      holidays.push({
        id: 'sukkot',
        category: 'jewish',
        nameHe: dayNum === 1 ? 'סוכות' : `סוכות (חול המועד · יום ${dayNum})`,
        nameEn: dayNum === 1 ? 'Sukkot' : `Sukkot (Day ${dayNum})`,
        dotColor: JEWISH_DOT_COLOR,
      });
    } else if (hp.month === 'Tishri' && hp.day === 22) {
      holidays.push({
        id: 'simchat-torah',
        category: 'jewish',
        nameHe: 'שמיני עצרת · שמחת תורה',
        nameEn: 'Shemini Atzeret / Simchat Torah',
        dotColor: JEWISH_DOT_COLOR,
      });
    }

    const hanukkahDay = getHanukkahDayNumber(year, monthIndex, day);
    if (hanukkahDay !== null) {
      holidays.push({
        id: 'hanukkah',
        category: 'jewish',
        nameHe: `חנוכה (נר ${hanukkahDay})`,
        nameEn: `Hanukkah (Day ${hanukkahDay})`,
        dotColor: JEWISH_DOT_COLOR,
      });
    }

    if ((hp.month === 'Adar' || hp.month === 'Adar II') && hp.day === 14) {
      holidays.push({
        id: 'purim',
        category: 'jewish',
        nameHe: 'פורים',
        nameEn: 'Purim',
        dotColor: JEWISH_DOT_COLOR,
      });
    }

    const lastPassoverDay = isIsraelLocale ? 21 : 22;
    if (hp.month === 'Nisan' && hp.day >= 15 && hp.day <= lastPassoverDay) {
      const pDay = hp.day - 14;
      const isEdge = pDay === 1 || hp.day === lastPassoverDay;
      holidays.push({
        id: 'passover',
        category: 'jewish',
        nameHe:
          pDay === 1
            ? 'פסח'
            : isEdge
              ? 'שביעי של פסח'
              : `פסח (חול המועד · יום ${pDay})`,
        nameEn: pDay === 1 ? 'Passover' : `Passover (Day ${pDay})`,
        dotColor: JEWISH_DOT_COLOR,
      });
    }

    if (hp.month === 'Sivan' && hp.day === 6) {
      holidays.push({
        id: 'shavuot',
        category: 'jewish',
        nameHe: 'שבועות',
        nameEn: 'Shavuot',
        dotColor: JEWISH_DOT_COLOR,
      });
    }
  }

  // --- Global holidays ---
  if (monthIndex === 0 && day === 1) {
    holidays.push({
      id: 'new-years-day',
      category: 'global',
      nameHe: 'ראש השנה האזרחית',
      nameEn: "New Year's Day",
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (monthIndex === 1 && day === 14) {
    holidays.push({
      id: 'valentines-day',
      category: 'global',
      nameHe: 'יום האהבה',
      nameEn: "Valentine's Day",
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (monthIndex === 9 && day === 31) {
    holidays.push({
      id: 'halloween',
      category: 'global',
      nameHe: 'ליל כל הקדושים',
      nameEn: 'Halloween',
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (isUsThanksgiving(year, monthIndex, day)) {
    holidays.push({
      id: 'thanksgiving',
      category: 'global',
      nameHe: 'חג ההודיה',
      nameEn: 'Thanksgiving',
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (monthIndex === 11 && day === 24) {
    holidays.push({
      id: 'christmas-eve',
      category: 'global',
      nameHe: 'ערב חג המולד',
      nameEn: 'Christmas Eve',
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (monthIndex === 11 && day === 25) {
    holidays.push({
      id: 'christmas-day',
      category: 'global',
      nameHe: 'חג המולד',
      nameEn: 'Christmas Day',
      dotColor: GLOBAL_DOT_COLOR,
    });
  } else if (monthIndex === 11 && day === 31) {
    holidays.push({
      id: 'new-years-eve',
      category: 'global',
      nameHe: 'ערב השנה החדשה',
      nameEn: "New Year's Eve",
      dotColor: GLOBAL_DOT_COLOR,
    });
  }

  return holidays;
}

export function getHolidayLabel(holiday: CalendarHoliday, isIsraelLocale: boolean): string {
  return isIsraelLocale ? holiday.nameHe : holiday.nameEn;
}
