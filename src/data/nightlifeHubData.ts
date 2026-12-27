import { GENERATED_ASSETS } from '../types/portal';

export type NightlifeDayFilter = 'tonight' | 'thu' | 'fri' | 'sat' | 'weekend';

export type NightlifeGenreFilter =
  | 'all'
  | 'hiphop'
  | 'rnb'
  | 'edm'
  | 'techno_rave'
  | 'mainstream';

export type NightlifeFashionScene =
  | 'all'
  | 'streetwear'
  | 'rave_techno'
  | 'smart_rooftop';

export interface NightlifeHubCityOption {
  id: string;
  labelHe: string;
  matchTokens: string[];
}

export const NIGHTLIFE_CITY_FILTERS: ReadonlyArray<NightlifeHubCityOption> = [
  { id: 'all', labelHe: 'כל הערים', matchTokens: [] },
  { id: 'תל אביב-יפו', labelHe: 'תל אביב', matchTokens: ['תל אביב', 'יפו', 'tlv'] },
  { id: 'חיפה', labelHe: 'חיפה', matchTokens: ['חיפה', 'קריות', 'כרמל'] },
  { id: 'ירושלים', labelHe: 'ירושלים', matchTokens: ['ירושלים', 'מחנה יהודה', 'נחלאות'] },
  { id: 'אילת', labelHe: 'אילת', matchTokens: ['אילת'] },
  { id: 'חו״ל', labelHe: 'חו״ל', matchTokens: ['בנגקוק', 'קופנגן', 'פוקט', 'תאילנד', 'ברלין', 'לונדון', 'חו״ל'] },
];

export const NIGHTLIFE_DAY_FILTERS: ReadonlyArray<{
  id: NightlifeDayFilter;
  labelHe: string;
}> = [
  { id: 'tonight', labelHe: 'הלילה' },
  { id: 'thu', labelHe: 'חמישי' },
  { id: 'fri', labelHe: 'שישי' },
  { id: 'sat', labelHe: 'שבת' },
  { id: 'weekend', labelHe: 'סופ״ש' },
];

export const NIGHTLIFE_GENRE_CHIPS: ReadonlyArray<{
  id: NightlifeGenreFilter;
  labelHe: string;
}> = [
  { id: 'all', labelHe: 'הכל' },
  { id: 'hiphop', labelHe: 'היפ-הופ' },
  { id: 'rnb', labelHe: 'R&B' },
  { id: 'edm', labelHe: 'EDM' },
  { id: 'techno_rave', labelHe: 'טכנו ורייבים' },
  { id: 'mainstream', labelHe: 'מיינסטרים' },
];

export const NIGHTLIFE_FASHION_SCENES: ReadonlyArray<{
  id: NightlifeFashionScene;
  labelHe: string;
}> = [
  { id: 'all', labelHe: 'כל הסצנות' },
  { id: 'streetwear', labelHe: 'Streetwear / היפ-הופ' },
  { id: 'rave_techno', labelHe: 'Rave / טכנו' },
  { id: 'smart_rooftop', labelHe: 'Smart Casual / רופטופ' },
];

export function matchesNightlifeCity(cityFilterId: string, candidateCity: string, candidateCountry = ''): boolean {
  if (!cityFilterId || cityFilterId === 'all' || cityFilterId === 'הכל') return true;
  const hay = `${candidateCity} ${candidateCountry}`.toLowerCase();
  const option = NIGHTLIFE_CITY_FILTERS.find((c) => c.id === cityFilterId || c.labelHe === cityFilterId);
  if (option && option.matchTokens.length > 0) {
    return option.matchTokens.some((tok) => hay.includes(tok.toLowerCase()));
  }
  return hay.includes(cityFilterId.toLowerCase());
}

export function matchesNightlifeDay(dayFilter: NightlifeDayFilter, itemDays: NightlifeDayFilter[]): boolean {
  if (dayFilter === 'tonight' || dayFilter === 'weekend') {
    return dayFilter === 'weekend'
      ? itemDays.some((d) => d === 'thu' || d === 'fri' || d === 'sat' || d === 'weekend')
      : true;
  }
  return itemDays.includes(dayFilter) || itemDays.includes('weekend') || itemDays.includes('tonight');
}

export interface SpotExtraMeta {
  crowdLevel: 'רגוע' | 'תוסס' | 'מפוצץ';
  ageRange: string;
  days: NightlifeDayFilter[];
}

const DEFAULT_SPOT_META_BY_ID: Record<string, SpotExtraMeta> = {
  'spot-tlv-rooftop-gold': { crowdLevel: 'מפוצץ', ageRange: '23+', days: ['tonight', 'thu', 'fri', 'weekend'] },
  'spot-tlv-block-underground': { crowdLevel: 'תוסס', ageRange: '21+', days: ['tonight', 'fri', 'sat', 'weekend'] },
  'spot-b7-forum-club': { crowdLevel: 'מפוצץ', ageRange: '20+', days: ['thu', 'fri', 'weekend'] },
  'spot-haifa-dancebar': { crowdLevel: 'תוסס', ageRange: '22+', days: ['tonight', 'thu', 'fri', 'sat'] },
  'spot-tlv-rooftop-speakeasy': { crowdLevel: 'תוסס', ageRange: '24+', days: ['tonight', 'thu', 'sat', 'weekend'] },
  'spot-jlm-mahane-yehuda-bar': { crowdLevel: 'מפוצץ', ageRange: '21+', days: ['tonight', 'thu', 'sat', 'weekend'] },
  'spot-jlm-cafe-wine': { crowdLevel: 'רגוע', ageRange: '23+', days: ['tonight', 'fri', 'sat'] },
  'spot-tlv-florentin-winebar': { crowdLevel: 'רגוע', ageRange: '22+', days: ['tonight', 'thu', 'fri', 'sat'] },
  'spot-eilat-beach-lounge': { crowdLevel: 'תוסס', ageRange: '19+', days: ['tonight', 'fri', 'sat', 'weekend'] },
  'spot-bangkok-rooftop': { crowdLevel: 'תוסס', ageRange: '22+', days: ['tonight', 'fri', 'sat', 'weekend'] },
  'spot-kohphangan-fullmoon': { crowdLevel: 'מפוצץ', ageRange: '20+', days: ['tonight', 'fri', 'sat', 'weekend'] },
  'spot-phuket-beachclub': { crowdLevel: 'תוסס', ageRange: '22+', days: ['tonight', 'thu', 'sat', 'weekend'] },
};

export function getSpotExtraMeta(spotId: string, baseGoing: number): SpotExtraMeta {
  const known = DEFAULT_SPOT_META_BY_ID[spotId];
  if (known) return known;
  const crowdLevel: SpotExtraMeta['crowdLevel'] =
    baseGoing >= 180 ? 'מפוצץ' : baseGoing >= 110 ? 'תוסס' : 'רגוע';
  return {
    crowdLevel,
    ageRange: baseGoing % 2 === 0 ? '21+' : '23+',
    days: ['tonight', 'thu', 'fri', 'sat', 'weekend'],
  };
}

export interface NightlifeDjEventItem {
  id: string;
  genre: Exclude<NightlifeGenreFilter, 'all'>;
  genreLabelHe: string;
  djName: string;
  eventTitleHe: string;
  venueHe: string;
  cityHe: string;
  countryHe: string;
  dateLabelHe: string;
  hoursHe: string;
  priceHe: string;
  ageRange: string;
  days: NightlifeDayFilter[];
  lineupHe: string[];
  descriptionHe: string;
  youtubeId: string;
  youtubeTitleHe: string;
  imageUrl: string;
  baseLikes: number;
  seedComments: Array<{ id: string; author: string; text: string; timeHe: string }>;
}

export const NIGHTLIFE_DJ_EVENTS: NightlifeDjEventItem[] = [
  {
    id: 'dj-tlv-hiphop-block',
    genre: 'hiphop',
    genreLabelHe: 'היפ-הופ',
    djName: 'DJ Roy Alon × MC Kobi',
    eventTitleHe: 'ליל בייס והיפ-הופ: קלאסיקות אטלנטה וישראלי חדש',
    venueHe: 'כולי עלמא · רחבה פנימית',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    dateLabelHe: 'הלילה · חמישי',
    hoursHe: '23:00 – 04:30',
    priceHe: 'חינם עד חצות · ₪50',
    ageRange: '22+',
    days: ['tonight', 'thu', 'weekend'],
    lineupHe: ['DJ Roy Alon', 'DJ Talya', 'MC Kobi Live'],
    descriptionHe: 'שתי עמדות פתוחות עם מעברים חדים בין טראפ, היפ-הופ 90s והיטים ישראליים חדשים עד השעות הקטנות.',
    youtubeId: 'jfKfPfyJRdk',
    youtubeTitleHe: 'סט היפ-הופ ואולדסקול · תל אביב',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseLikes: 142,
    seedComments: [
      { id: 'c1', author: 'מאיה כ.', text: 'הסט של רוי שבוע שעבר היה מטורף, ממליצה להגיע עד 23:30 לפני התור.', timeHe: 'לפני 2 שע׳' },
    ],
  },
  {
    id: 'dj-tlv-techno-warehouse',
    genre: 'techno_rave',
    genreLabelHe: 'טכנו ורייבים',
    djName: 'DJ Noa Ben-Ari',
    eventTitleHe: 'Underground Pulse: מלודיק טכנו ורייב לילה ארוך',
    venueHe: 'מחסן 4 · דרום תל אביב',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    dateLabelHe: 'שישי בלילה',
    hoursHe: '00:00 – 08:00',
    priceHe: '₪95 מוקדמות · ₪130 בכניסה',
    ageRange: '23+',
    days: ['fri', 'sat', 'weekend'],
    lineupHe: ['Noa Ben-Ari', 'Rami K (Berlin)', 'Omer Acid'],
    descriptionHe: 'מערכת סאונד חדה, תאורת לייזר מינימליסטית ורחבה שמחזיקה אנרגיה רצופה עד אור ראשון.',
    youtubeId: 'DWcJFNfaw9c',
    youtubeTitleHe: 'Deep Melodic Techno Live Mix',
    imageUrl: GENERATED_ASSETS.nightlifeThailandFullmoon,
    baseLikes: 218,
    seedComments: [
      { id: 'c2', author: 'עומר ל.', text: 'מישהו יוצא מהצפון לרייב הזה בשישי? יש מקום ברכב.', timeHe: 'לפני 40 דק׳' },
    ],
  },
  {
    id: 'dj-jlm-rnb-velvet',
    genre: 'rnb',
    genreLabelHe: 'R&B',
    djName: 'DJ Lior & Vocal Set',
    eventTitleHe: 'Velvet R&B Nights: סול, ניאו-סול ודואטים חיים',
    venueHe: 'בר המעבדה · גן הפעמון',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    dateLabelHe: 'מוצ״ש · הלילה',
    hoursHe: '21:30 – 02:30',
    priceHe: '₪40 כולל צ׳ייסר',
    ageRange: '21+',
    days: ['tonight', 'sat', 'weekend'],
    lineupHe: ['DJ Lior', 'Shiraz (Live Vocals)', 'Ben Sax'],
    descriptionHe: 'וייב סקסי ורגוע שמתאים במיוחד לדייטים וחברים שאוהבים לשיר בקול רם את כל הלהיטים של שנות ה-2000 ועד היום.',
    youtubeId: '4xDzrJKXOOY',
    youtubeTitleHe: 'Smooth R&B & Soul Rooftop Mix',
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseLikes: 96,
    seedComments: [],
  },
  {
    id: 'dj-haifa-edm-port',
    genre: 'edm',
    genreLabelHe: 'EDM',
    djName: 'DJ Gal Malka',
    eventTitleHe: 'Port Sunset EDM: דרופים פתוחים מול נמל חיפה',
    venueHe: 'טראסת הנמל · עיר תחתית',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    dateLabelHe: 'חמישי ושישי',
    hoursHe: '22:00 – 04:00',
    priceHe: '₪65 בכניסה',
    ageRange: '20+',
    days: ['thu', 'fri', 'weekend'],
    lineupHe: ['Gal Malka', 'Yoni B', 'Aviv Mash'],
    descriptionHe: 'ביג-רום, פרוגרסיב האוס ורמיקסים ישראליים שמקפיצים את כל העיר התחתית.',
    youtubeId: '5qap5aO4i9A',
    youtubeTitleHe: 'Festival EDM Warmup Set',
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    baseLikes: 129,
    seedComments: [],
  },
  {
    id: 'dj-eilat-mainstream-beach',
    genre: 'mainstream',
    genreLabelHe: 'מיינסטרים',
    djName: 'DJ Itai Perez',
    eventTitleHe: 'שישי של להיטים בחוף: פופ, ישראלי ורגאטון',
    venueHe: 'דקל ביץ׳ · חוף הדרומי',
    cityHe: 'אילת',
    countryHe: 'ישראל',
    dateLabelHe: 'כל הסופ״ש',
    hoursHe: '20:30 – 03:30',
    priceHe: 'כניסה חופשית בהזמנה',
    ageRange: '19+',
    days: ['tonight', 'thu', 'fri', 'sat', 'weekend'],
    lineupHe: ['Itai Perez', 'DJ Amit'],
    descriptionHe: 'חגיגה קיצית פתוחה עם כל מה שכיף לרקוד אליו בחופשה — בלי פלצנות ובלי קוד לבוש נוקשה.',
    youtubeId: 'rUxyKA_-grg',
    youtubeTitleHe: 'Summer Beach Party Hits',
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    baseLikes: 174,
    seedComments: [],
  },
  {
    id: 'dj-abroad-rave-bangkok',
    genre: 'techno_rave',
    genreLabelHe: 'טכנו ורייבים',
    djName: 'DJ Shai × Koh Phangan Crew',
    eventTitleHe: 'מפגש ישראלים · Afro-Tech & Jungle Rave',
    venueHe: 'Eden Terrace · קופנגן / בנגקוק',
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    dateLabelHe: 'שבת · 22:00 שעון מקומי',
    hoursHe: '22:00 – 06:00',
    priceHe: '300฿ כולל דרינק',
    ageRange: '20+',
    days: ['tonight', 'sat', 'weekend'],
    lineupHe: ['Shai (TLV)', 'Mook (BKK)', 'Dan Sunrise'],
    descriptionHe: 'אם אתם בטיול אחרי צבא או בנסיעת עבודה — זה המפגש הישראלי הכי חם באסיה בסופ״ש הזה.',
    youtubeId: 'DWcJFNfaw9c',
    youtubeTitleHe: 'Jungle Sunset Afro-Tech Set',
    imageUrl: GENERATED_ASSETS.nightlifeThailandFullmoon,
    baseLikes: 203,
    seedComments: [],
  },
];

export interface NightlifeDrinkSpot {
  id: string;
  venueName: string;
  kindLabelHe: 'קוקטיילים' | 'בר יין' | 'בירת קראפט';
  cityHe: string;
  countryHe: string;
  addressHe: string;
  happyHourStartHour: number;
  happyHourEndHour: number;
  happyHourDealHe: string;
  rating: number;
  days: NightlifeDayFilter[];
  imageUrl: string;
  descriptionHe: string;
  signatureDrinks: Array<{ nameHe: string; noteHe: string; priceHe: string }>;
  baseLikes: number;
}

export const NIGHTLIFE_DRINK_SPOTS: NightlifeDrinkSpot[] = [
  {
    id: 'drink-tlv-imperial',
    venueName: 'ספייסהאוס דיזנגוף · קוקטייל לאב',
    kindLabelHe: 'קוקטיילים',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'דיזנגוף 117, תל אביב',
    happyHourStartHour: 18,
    happyHourEndHour: 21,
    happyHourDealHe: '1+1 על כל קוקטיילי הבית',
    rating: 4.8,
    days: ['tonight', 'thu', 'fri', 'sat', 'weekend'],
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    descriptionHe: 'בר קוקטיילים אלגנטי עם מנות שרינג קלילות, תפריט מתחלף בכל עונה ואווירה אינטימית שמתחממת מהר.',
    signatureDrinks: [
      { nameHe: 'תל אביב ספייסי מרגריטה', noteHe: 'טקילה, פסיפלורה וצ׳ילי מעושן', priceHe: '₪58' },
      { nameHe: 'פינק ריף שפריץ', noteHe: 'ג׳ין אשכולית, רוזמרין וטוניק יבש', priceHe: '₪54' },
    ],
    baseLikes: 164,
  },
  {
    id: 'drink-tlv-florentin-wine',
    venueName: 'בציר 42 · בר יין טבעי',
    kindLabelHe: 'בר יין',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'ויטל 14, פלורנטין',
    happyHourStartHour: 17,
    happyHourEndHour: 20,
    happyHourDealHe: '30% על כל הבקבוקים והכוסות',
    rating: 4.7,
    days: ['tonight', 'thu', 'fri', 'sat'],
    imageUrl: GENERATED_ASSETS.marketApt,
    descriptionHe: 'יינות בוטיק מהגליל ומיהודה לצד גבינות מקומיות, פוקאצ׳ה מהטאבון ושולחנות עץ פתוחים ברחוב.',
    signatureDrinks: [
      { nameHe: 'פטי-נאט גלילי צונן', noteHe: 'מבעבע פירותי ורענן', priceHe: '₪46' },
      { nameHe: 'רוזה מערב הים', noteHe: 'מינרלי וקליל לערב חם', priceHe: '₪42' },
    ],
    baseLikes: 112,
  },
  {
    id: 'drink-haifa-craft',
    venueName: 'מבשלת הנמל · בר ברזים',
    kindLabelHe: 'בירת קראפט',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    addressHe: 'הנמל 24, עיר תחתית',
    happyHourStartHour: 18,
    happyHourEndHour: 20,
    happyHourDealHe: 'חצי ליטר ב-₪26 + צ׳יפס מתנה',
    rating: 4.6,
    days: ['tonight', 'thu', 'fri', 'weekend'],
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    descriptionHe: '14 ברזי בירה ישראלית מהחבית, מרפסת תחת כיפת השמיים וקהל חיפאי לבבי.',
    signatureDrinks: [
      { nameHe: 'כרמל IPA', noteHe: 'מרירות מאוזנת והדרים', priceHe: '₪34' },
      { nameHe: 'חיטה קיצית', noteHe: 'חלקה וקלה לשתייה', priceHe: '₪32' },
    ],
    baseLikes: 95,
  },
  {
    id: 'drink-jlm-cellar',
    venueName: 'המרתף של אבן גבירול · ירושלים',
    kindLabelHe: 'קוקטיילים',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    addressHe: 'שלומציון המלכה 8',
    happyHourStartHour: 19,
    happyHourEndHour: 22,
    happyHourDealHe: 'קוקטייל שני ב-50%',
    rating: 4.8,
    days: ['tonight', 'thu', 'sat', 'weekend'],
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    descriptionHe: 'קמרונות אבן ירושלמית, תאורת נרות וקוקטיילים מקוריים עם זעתר, תאנים וויסקי מעושן.',
    signatureDrinks: [
      { nameHe: 'זעתר סאוור', noteHe: 'ג׳ין, לימון טרי וסירופ זעתר', priceHe: '₪52' },
      { nameHe: 'אספרסו מחנה יהודה', noteHe: 'קולד-ברו מקומי ורום כהה', priceHe: '₪56' },
    ],
    baseLikes: 138,
  },
  {
    id: 'drink-eilat-tiki',
    venueName: 'טיקי לאונג׳ · קו המים',
    kindLabelHe: 'קוקטיילים',
    cityHe: 'אילת',
    countryHe: 'ישראל',
    addressHe: 'טיילת חוף הדקל, אילת',
    happyHourStartHour: 16,
    happyHourEndHour: 19,
    happyHourDealHe: '2 קוקטיילי שקיעה ב-₪68',
    rating: 4.7,
    days: ['tonight', 'fri', 'sat', 'weekend'],
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    descriptionHe: 'ממש על החול מול המפרץ — קוקטיילים טרופיים בכוסות קרמיקה עם מוזיקת שקיעה רגועה.',
    signatureDrinks: [
      { nameHe: 'מאי טאי מפרץ אילת', noteHe: 'רום כהה, ליים ושקד מתוק', priceHe: '₪52' },
      { nameHe: 'מנגו קראש', noteHe: 'מנגו טרי, וודקה ונענע', priceHe: '₪48' },
    ],
    baseLikes: 121,
  },
];

export interface NightlifeDatingEvent {
  id: string;
  titleHe: string;
  venueHe: string;
  cityHe: string;
  countryHe: string;
  scheduleHe: string;
  ageGroupHe: string;
  vibeBadgeHe: string;
  icebreakerHe: string;
  days: NightlifeDayFilter[];
  imageUrl: string;
  baseLikes: number;
}

export const NIGHTLIFE_DATING_EVENTS: NightlifeDatingEvent[] = [
  {
    id: 'date-tlv-singles-rooftop',
    titleHe: 'ערב פנויים-פנויות על הגג: קוקטייל ראשון כלול',
    venueHe: 'ליילנד רופטופ · שדרות רוטשילד',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    scheduleHe: 'חמישי · 21:00',
    ageGroupHe: '24–34',
    vibeBadgeHe: 'מינגלינג פתוח',
    icebreakerHe: '״איזה קוקטייל בתפריט הכי מתאר את המצב רוח שלך הערב?״',
    days: ['tonight', 'thu', 'weekend'],
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseLikes: 187,
  },
  {
    id: 'date-haifa-wine-trivia',
    titleHe: 'יין, מוזיקה וטריוויה בקבוצות קטנות — להכיר בטבעיות',
    venueHe: 'גלריית הבר · כרמל',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    scheduleHe: 'מוצ״ש · 20:30',
    ageGroupHe: '23–32',
    vibeBadgeHe: 'ללא לחץ',
    icebreakerHe: '״בלי לנחש — קבוצה של רומנטיקנים או ריאליסטים?״',
    days: ['sat', 'weekend'],
    imageUrl: GENERATED_ASSETS.marketApt,
    baseLikes: 109,
  },
  {
    id: 'date-jlm-jazz-mingle',
    titleHe: 'ערב ג׳אז ושיחות טובות בבר האבן',
    venueHe: 'חצר היין · נחלאות',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    scheduleHe: 'הלילה · 21:00',
    ageGroupHe: '22–30',
    vibeBadgeHe: 'דייט קליל',
    icebreakerHe: '״מה השיר היחיד שלא נמאס לך ממנו גם בפעם ה-100?״',
    days: ['tonight', 'thu', 'fri'],
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    baseLikes: 94,
  },
  {
    id: 'date-abroad-bkk-social',
    titleHe: 'מפגש ישראלים בחו״ל: דרינק ראשון וטיפים להמשך הטיול',
    venueHe: 'Skyline Lounge · סוקומוויט',
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    scheduleHe: 'שישי · 20:00',
    ageGroupHe: '21–35',
    vibeBadgeHe: 'חברתי ובינלאומי',
    icebreakerHe: '״מאיפה הגעת וכמה זמן עוד נשאר לך בתאילנד?״',
    days: ['fri', 'sat', 'weekend'],
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    baseLikes: 152,
  },
];

export interface NightlifeFashionGuide {
  id: string;
  scene: Exclude<NightlifeFashionScene, 'all'>;
  sceneLabelHe: string;
  titleHe: string;
  subtitleHe: string;
  doorPolicyHe: string;
  wearHe: string[];
  avoidHe: string[];
  tipHe: string;
  paletteHexes: string[];
  imageUrl: string;
  baseLikes: number;
}

export const NIGHTLIFE_FASHION_GUIDES: NightlifeFashionGuide[] = [
  {
    id: 'fash-streetwear-hiphop',
    scene: 'streetwear',
    sceneLabelHe: 'Streetwear / היפ-הופ',
    titleHe: 'סטריט-וור תל אביבי: נוח, בטוח וחד',
    subtitleHe: 'איך לבלוט ברחבת ההיפ-הופ בלי להרגיש בתחפושת',
    doorPolicyHe: 'סלקציה רגועה — שמים לב לסניקרס נקיות ולמראה מטופח',
    wearHe: [
      'טי-שירט אוברסייז איכותית או חולצת פלנל פתוחה מעל גופייה',
      'מכנסי קרגו / ג׳ינס בגזרה רחבה נקייה',
      'סניקרס קלאסיות במצב מצוין + תכשיט עדין (שרשרת כסף / טבעת)',
    ],
    avoidHe: [
      'כפכפי גומי או מכנסי אימון מרופטים',
      'תיקים גדולים מדי שלא נוחים ברחבה',
    ],
    tipHe: 'טיפ מהבליינים: טוטאל-לוק מונוכרומטי (שחור / אבן) עם נגיעת צבע אחת בנעליים תמיד מנצח.',
    paletteHexes: ['#111827', '#57534E', '#E5E7EB', '#F97316'],
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseLikes: 168,
  },
  {
    id: 'fash-rave-techno',
    scene: 'rave_techno',
    sceneLabelHe: 'Rave / טכנו',
    titleHe: 'מחסן לילה ורייבים: שחור נושם ופונקציונלי',
    subtitleHe: 'לרקוד 6 שעות ברצף ולהישאר בסטייל מינימליסטי',
    doorPolicyHe: 'גישה חופשית ומכילה — העיקר להיראות בעניין של המוזיקה',
    wearHe: [
      'בדים קלילים ונושמים בגווני שחור, פחם או מטאלי עדין',
      'נעלי ספורט/בוטס נוחות במיוחד שמתאימות לעמידה ארוכה',
      'פאוץ׳ חוצה-גוף קומפקטי לטלפון ולמפתחות',
    ],
    avoidHe: [
      'עקבים גבוהים או נעליים חדשות שגורמות לשלפוחיות',
      'בישום כבד מדי בחללים סגורים',
    ],
    tipHe: 'קחו שכבה דקה שנוח לקשור על המותן — בפנים חם, ובדרך הביתה ב-06:00 בבוקר יש בריזה קרירה.',
    paletteHexes: ['#09090B', '#27272A', '#71717A', '#A855F7'],
    imageUrl: GENERATED_ASSETS.nightlifeThailandFullmoon,
    baseLikes: 214,
  },
  {
    id: 'fash-smart-rooftop',
    scene: 'smart_rooftop',
    sceneLabelHe: 'Smart Casual / רופטופ',
    titleHe: 'רופטופ ובר קוקטיילים: אלגנטי-קליל',
    subtitleHe: 'האיזון המדויק בין דייט מוצלח לכניסה חלקה בפתח',
    doorPolicyHe: 'מומלץ לוק מסודר — חלק מהגגות מבקשים סניקרס חלקות או נעלי ערב',
    wearHe: [
      'חולצת מכופתרת פשתן/כותנה קלה או סריג דק בגזרה מחמיאה',
      'מכנסי צ׳ינו, שמלת מידי קלילה או חצאית עם טופ חלק',
      'בלייזר דק או ז׳קט עור קצר לישיבה על הגג מול הרוח',
    ],
    avoidHe: [
      'כפכפי חוף וגופיות ספורט (גם בקיץ)',
      'לוגואים גדולים וצעקניים',
    ],
    tipHe: 'שמרו על גוונים חמים (קרם, שמפניה, זית או נייבי) — נראים מדהים בתאורת שקיעה ונרות.',
    paletteHexes: ['#FAF5EB', '#1E3A5F', '#0F5E43', '#D4A54B'],
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseLikes: 191,
  },
];

export function computeHappyHourStatus(startHour: number, endHour: number): {
  active: boolean;
  labelHe: string;
} {
  const now = new Date();
  const curMinutes = now.getHours() * 60 + now.getMinutes();
  const startMin = startHour * 60;
  const endMin = endHour * 60;

  if (curMinutes >= startMin && curMinutes < endMin) {
    const rem = endMin - curMinutes;
    const h = Math.floor(rem / 60);
    const m = rem % 60;
    const remStr = h > 0 ? `${h}:${String(m).padStart(2, '0')} שע׳` : `${m} דק׳`;
    return { active: true, labelHe: `פעיל עכשיו · נותר ${remStr}` };
  }
  if (curMinutes < startMin) {
    const diff = startMin - curMinutes;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    const startStr = h > 0 ? `מתחיל בעוד ${h}:${String(m).padStart(2, '0')}` : `מתחיל בעוד ${m} דק׳`;
    return { active: false, labelHe: `${startHour}:00–${endHour}:00 · ${startStr}` };
  }
  return { active: false, labelHe: `מחר ב-${startHour}:00–${endHour}:00` };
}
