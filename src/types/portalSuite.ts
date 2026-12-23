export type HoroscopeSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type HoroscopeElementHe = 'אש' | 'אדמה' | 'אוויר' | 'מים';

export interface HoroscopeSignMeta {
  id: HoroscopeSignId;
  nameHe: string;
  symbol: string;
  dateRange: string;
  elementHe: HoroscopeElementHe;
  rulingPlanetHe: string;
  luckyColorHe: string;
  accentGradient: string;
}

export interface HoroscopeSignForecast {
  signId: HoroscopeSignId;
  signNameHe: string;
  symbol: string;
  dateRange: string;
  updatedAtIso: string;
  dailyHeadlineHe: string;
  dailySummaryHe: string;
  weeklySummaryHe: string;
  dailyScores: {
    love: number;
    career: number;
    energy: number;
    luck: number;
  };
  overview: string;
  love: {
    singles: string;
    couples: string;
    compatibleSigns: [string, string, string];
    bestMonthsForLove: string[];
  };
  careerAndMoney: string;
  emotionalDilemma: string;
  numerology: {
    annualNumber: number;
    titleHe: string;
    explanation: string;
  };
  tarotCard: {
    cardNameHe: string;
    cardNameEn: string;
    symbolism: string;
    message: string;
  };
  crystal: {
    stoneNameHe: string;
    planetLinkHe: string;
    properties: string;
  };
  timeline: {
    challengingMonths: string[];
    opportunityMonths: string[];
    peakMonthNoteHe: string;
  };
  profile: {
    elementHe: HoroscopeElementHe;
    rulingPlanetHe: string;
    modalityHe: 'יוזם' | 'קבוע' | 'משתנה';
    coreStrengths: string[];
    shadowTraits: string[];
    compatibilityMatrix: {
      signNameHe: string;
      score: number;
      noteHe: string;
    }[];
  };
}

export interface HoroscopeCachePayload {
  source: 'cloudflare_kv' | 'express_cache' | 'local_fallback';
  generatedDateIso: string;
  nextRefreshIso: string;
  hebrewDateLabel: string;
  signs: Record<HoroscopeSignId, HoroscopeSignForecast>;
}

export type DailyUtilitySectionId =
  | 'shabbat'
  | 'calendar'
  | 'vacations'
  | 'airport'
  | 'names'
  | 'blessings'
  | 'deals'
  | 'health'
  | 'charts'
  | 'schedule';

export interface LocalizedWeatherInfo {
  city: string;
  tempC: number;
  feelsLikeC: number;
  conditionHe: string;
  icon: 'sun' | 'partly' | 'cloud' | 'rain' | 'wind';
  humidityPct: number;
  windKmh: number;
  live: boolean;
  updatedAtIso: string;
}

export interface DualDateHeaderInfo {
  gregorianShort: string;
  dayOfWeekHe: string;
  hebrewDateHe: string;
  formattedStripHe: string;
  isoDate: string;
}

export interface ShabbatZmanimInfo {
  city: string;
  parashaHe: string;
  candleLighting: string;
  havdalah: string;
  shabbatDateHe: string;
  zmanim: {
    alotHaShachar: string;
    sunrise: string;
    sofZmanShma: string;
    chatzot: string;
    minchaGedola: string;
    plagHaMincha: string;
    sunset: string;
    tzeitHaKochavim: string;
  };
  live: boolean;
}

export interface VacationScheduleEntry {
  id: string;
  titleHe: string;
  hebrewDateHe: string;
  gregorianRangeHe: string;
  daysCount: number;
  appliesTo: 'בתי ספר וגנים' | 'שבתון ארצי' | 'מועדי ישראל' | 'בין הזמנים';
  notesHe: string;
}

export interface AirportLoadStatus {
  terminal3Level: 'נמוך' | 'בינוני' | 'גבוה' | 'עמוס מאוד';
  terminal1Level: 'נמוך' | 'בינוני' | 'גבוה';
  securityWaitMin: number;
  checkinWaitMin: number;
  passportWaitMin: number;
  departuresToday: number;
  arrivalsToday: number;
  passengersEstimate: number;
  recommendedArrivalHours: number;
  updatedAtHe: string;
  live: boolean;
  tipHe: string;
}

export interface BabyNameEntry {
  id: string;
  nameHe: string;
  gender: 'בנים' | 'בנות' | 'יוניסקס';
  origin: 'תנ״כי' | 'עברי מודרני' | 'טבע ונוף' | 'בינלאומי';
  firstLetter: string;
  meaningHe: string;
  numerologyValue: number;
  traitsHe: string;
}

export interface BlessingEntry {
  id: string;
  categoryHe: 'שבת וחג' | 'אוכל ושתייה' | 'דרך והגנה' | 'בוקר ולילה' | 'אירועים מיוחדים';
  titleHe: string;
  whenToSayHe: string;
  textHe: string;
  shortNoteHe: string;
}

export interface PriceDealEntry {
  id: string;
  categoryHe: 'אלקטרוניקה' | 'בית ועיצוב' | 'אופנה ולייפסטייל' | 'סופר ופארם' | 'טיסות ונופש';
  titleHe: string;
  merchantHe: string;
  originalPriceIls: number;
  dealPriceIls: number;
  discountPct: number;
  couponCode?: string;
  validUntilHe: string;
  cityOrOnline: string;
}

export interface HealthIndexEntry {
  id: string;
  letter: string;
  titleHe: string;
  categoryHe: 'מחלות נפוצות' | 'תרופות ותכשירים' | 'בדיקות ומדדים' | 'בריאות המשפחה';
  summaryHe: string;
  symptomsOrUsesHe: string;
  whenToSeeDoctorHe: string;
}

export interface ChartLeaderboardEntry {
  rank: number;
  prevRank: number;
  titleHe: string;
  artistOrCreatorHe: string;
  category: 'מוזיקה ישראלית' | 'פודקאסטים' | 'טרנדים ברשת';
  metricLabelHe: string;
  weeksOnChart: number;
}

export interface BroadcastScheduleEntry {
  id: string;
  channelHe: string;
  timeHe: string;
  titleHe: string;
  categoryHe: 'חדשות ואקטואליה' | 'בידור וריאליטי' | 'ספורט' | 'אירועי קהילה LIVE';
  isLiveNow?: boolean;
  descriptionHe: string;
}

export interface ThreadedTalkbackItem {
  id: string;
  parentId: string | null;
  authorName: string;
  authorCity: string;
  createdAtHe: string;
  titleHe: string;
  bodyHe: string; // empty string = "ללא תוכן" (title-only comment like Israeli portals)
  likes: number;
  dislikes: number;
  isAiWorker?: boolean;
  reported?: boolean;
}

export interface AccessibilityPrefs {
  fontScale: 'normal' | 'lg' | 'xl';
  highContrast: boolean;
  monochrome: boolean;
  highlightLinks: boolean;
  pauseAnimations: boolean;
  pausePrayerPulse: boolean;
  readableFont: boolean;
  narrationEnabled: boolean;
}

export type TraditionLevel = 'secular' | 'traditional' | 'observant';

export interface UserProfileTraditionSettings {
  traditionLevel: TraditionLevel;
  prayerAlertsEnabled: boolean;
  shabbatQuietMode: boolean;
}

export interface PrayerTimeAlert {
  prayerId: 'shacharit' | 'mincha' | 'maariv' | 'shabbat_candles';
  labelHe: string;
  timeHHMM: string;
  countdownHe: string;
  isWindowActive: boolean;
  snippetTitleHe: string;
  snippetTextHe: string;
  psalmChapter: number;
}

export interface HevrutaGroup {
  id: string;
  titleHe: string;
  genderTrack: 'גברים בלבד' | 'נשים בלבד' | 'משפחות וקהילה';
  topicTag: 'גמרא' | 'הלכה' | 'פרשת השבוע' | 'מוסר ומחשבה';
  scheduleHe: string;
  locationOrZoomHe: string;
  membersCount: number;
  descHe: string;
}

export interface ShidduchProfile {
  id: string;
  displayName: string;
  age: number;
  city: string;
  hashkafaHe: 'דתי לאומי' | 'תורני' | 'מסורתי שומר שבת' | 'חרדי מודרני';
  nusach: 'אשכנז' | 'ספרד' | 'עדות המזרח';
  familyValuesHe: string;
  occupationHe: string;
  seekingHe: string;
  shadchanNameHe: string;
  avatarUrl: string;
}

export interface DailyPasuk {
  id: string;
  verseNikudHe: string;
  citationHe: string;
  reflectionHe: string;
  dateIso: string;
  source: 'cloudflare_kv' | 'local_fallback';
}

export type PortalSuiteView =
  | null
  | { kind: 'horoscope'; sign?: HoroscopeSignId }
  | { kind: 'utilities'; section?: DailyUtilitySectionId }
  | { kind: 'topic'; tag: string }
  | { kind: 'creator'; authorId: string; authorName?: string };
