import type { Express, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

export type BrokerCategory =
  | 'all'
  | 'breaking'
  | 'gossip'
  | 'interesting'
  | 'amazing'
  | 'local'
  | 'holidays'
  | 'events'
  | 'opinions'
  | 'tech'
  | 'stocks';

export interface BrokerFeedItem {
  id: string;
  category: BrokerCategory;
  beamColor: 'red' | 'yellow' | 'blue' | 'emerald';
  categoryLabelHe: string;
  titleHe: string;
  summaryHe: string;
  sourceName: string;
  sourceUrl: string;
  publishedHintHe: string;
  isGroundedLive: boolean;
}

export interface BrokerAnimalFact {
  id: string;
  speciesKey: 'monkey' | 'bird' | 'rabbit' | 'turtle' | 'fox' | 'gecko';
  nameHe: string;
  factHe: string;
  habitatHe: string;
}

export interface BrokerTrendsPayload {
  ok: true;
  generatedAt: string;
  isGroundedLive: boolean;
  cityHe: string;
  trendingTopics: Array<{
    id: string;
    tagHe: string;
    headlineHe: string;
    category: BrokerCategory;
    beamColor: 'red' | 'yellow' | 'blue' | 'emerald';
    heatScore: number;
    sourceUrl?: string;
  }>;
  triviaQuestion: {
    questionHe: string;
    optionsHe: string[];
    correctIndex: number;
    funFactHe: string;
  };
  animalsDb: BrokerAnimalFact[];
  companionNudgeHe: string;
}

export interface BrokerForecastPayload {
  ok: true;
  cityHe: string;
  updatedAt: string;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windKmh: number;
    conditionHe: string;
    isDay: boolean;
  };
  hourly: Array<{
    hour: string;
    tempC: number;
    rainProb: number;
    conditionHe: string;
  }>;
  daily: Array<{
    dateIso: string;
    dayNameHe: string;
    minC: number;
    maxC: number;
    rainProb: number;
    conditionHe: string;
  }>;
  destCurrent?: {
    labelHe: string;
    tempC: number;
    conditionHe: string;
  };
  calendar: {
    todayGregorianHe: string;
    todayHebrewHe: string;
    upcomingHolidays: Array<{
      titleHe: string;
      dateHe: string;
      daysUntil: number;
    }>;
  };
}

export interface BrokerMarketQuote {
  symbol: string;
  nameHe: string;
  group: 'indices' | 'stocks' | 'fx' | 'crypto';
  priceDisplay: string;
  changePct: number;
  isLive: boolean;
}

const VALID_CATEGORIES = new Set<BrokerCategory>([
  'all',
  'breaking',
  'gossip',
  'interesting',
  'amazing',
  'local',
  'holidays',
  'events',
  'opinions',
  'tech',
  'stocks',
]);

const CATEGORY_META: Record<
  BrokerCategory,
  { labelHe: string; beamColor: 'red' | 'yellow' | 'blue' | 'emerald'; searchPromptHe: string }
> = {
  all: {
    labelHe: 'מבזקים וטרנדים',
    beamColor: 'red',
    searchPromptHe:
      'חדשות חמות בישראל היום, רכילות ובידור, טכנולוגיה וגאדג׳טים, כלכלה, תרבות ואירועים מעניינים בישראל',
  },
  breaking: {
    labelHe: 'מבזק חם',
    beamColor: 'red',
    searchPromptHe: 'מבזקי חדשות דחופים ועדכניים בישראל ובעולם מהשעות האחרונות',
  },
  gossip: {
    labelHe: 'בידור ורכילות',
    beamColor: 'yellow',
    searchPromptHe: 'רכילות סלבס, טלוויזיה, מוזיקה ישראלית ובידור הכי מדוברים היום בישראל',
  },
  interesting: {
    labelHe: 'מעניין וסקרנות',
    beamColor: 'emerald',
    searchPromptHe: 'סיפורים מרתקים, מדע פופולרי, היסטוריה מפתיעה וגילויים מעניינים מהיום',
  },
  amazing: {
    labelHe: 'וואו ומדהים',
    beamColor: 'yellow',
    searchPromptHe: 'שיאים מדהימים, טבע עוצר נשימה, חלל ותופעות מפתיעות בעולם השבוע',
  },
  local: {
    labelHe: 'מקומי לידך',
    beamColor: 'emerald',
    searchPromptHe: 'אירועים, תרבות, מסעדות וחדשות מקומיות בישראל',
  },
  holidays: {
    labelHe: 'חגים ומועדים',
    beamColor: 'emerald',
    searchPromptHe: 'חגים קרובים בישראל, פרשת השבוע, זמני שבת ואירועי מסורת וקהילה',
  },
  events: {
    labelHe: 'הופעות ואירועים',
    beamColor: 'emerald',
    searchPromptHe: 'הופעות חיות, פסטיבלים, מסיבות ותערוכות מומלצות בישראל השבוע',
  },
  opinions: {
    labelHe: 'דעות ודיונים',
    beamColor: 'yellow',
    searchPromptHe: 'טורי דעה, דיונים חברתיים ונושאים שמעסיקים את הציבור הישראלי היום',
  },
  tech: {
    labelHe: 'טק וגאדג׳טים',
    beamColor: 'blue',
    searchPromptHe: 'חדשות הייטק ישראלי, בינה מלאכותית, סמארטפונים, גאדג׳טים ורכב חשמלי',
  },
  stocks: {
    labelHe: 'שווקים וכלכלה',
    beamColor: 'blue',
    searchPromptHe: 'בורסת תל אביב ת״א 35, וול סטריט S&P 500, דולר שקל וכלכלה ישראלית היום',
  },
};

const CACHE_TTL_MS = 10 * 60_000;
const liveCache = new Map<string, { expiresAt: number; items: BrokerFeedItem[]; isGroundedLive: boolean; generatedAt: string }>();
const trendsCache = new Map<string, { expiresAt: number; payload: BrokerTrendsPayload }>();
const forecastCache = new Map<string, { expiresAt: number; payload: BrokerForecastPayload }>();
let marketsCache: { expiresAt: number; quotes: BrokerMarketQuote[]; updatedAt: string; noteHe: string } | null = null;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeShortText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, maxLen);
}

function extractUrlCitations(interaction: unknown): Array<{ url: string; title?: string }> {
  const sources: Array<{ url: string; title?: string }> = [];
  const seen = new Set<string>();
  const steps = (interaction as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> })?.steps ?? [];
  for (const step of steps) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann.url) {
              const safe = safeHttpUrl(ann.url);
              if (safe && !seen.has(safe)) {
                seen.add(safe);
                sources.push({ url: safe, title: sanitizeShortText(ann.title, 80) });
              }
            }
          }
        }
      }
    }
  }
  return sources;
}

function weatherCodeToHebrew(code: number): string {
  if (code === 0) return 'בהיר ונעים';
  if (code <= 3) return 'מעונן חלקית';
  if (code <= 48) return 'ערפל קל';
  if (code <= 57) return 'טפטוף';
  if (code <= 67) return 'גשום';
  if (code <= 77) return 'שלג / ברד';
  if (code <= 82) return 'ממטרים לסירוגין';
  return 'סופת רעמים';
}

const DEFAULT_ANIMALS_DB: BrokerAnimalFact[] = [
  {
    id: 'ani-monkey',
    speciesKey: 'monkey',
    nameHe: 'קוף ג׳ונגל סקרן',
    factHe: 'קופי מקוק בתאילנד מזהים פרצופים של חברים גם אחרי שנים, ולומדים לפתוח אגוזים יחד.',
    habitatHe: 'צפון תאילנד ויערות גשם',
  },
  {
    id: 'ani-bird',
    speciesKey: 'bird',
    nameHe: 'ציפור טרופית ירוקה',
    factHe: 'ציפורי שיר טרופיות יוצרות דואטים מתוזמנים בדיוק של מאיות השנייה כדי לברך את הזריחה.',
    habitatHe: 'צמרות עצים וחופי טרופי',
  },
  {
    id: 'ani-rabbit',
    speciesKey: 'rabbit',
    nameHe: 'ארנבון חופשי',
    factHe: 'כאשר ארנב קופץ ומסובב את האוויר (״בינקי״) — זה הסימן הכי שמח שלו שכיף לו!',
    habitatHe: 'שדות ירוקים וגבעות ישראל',
  },
  {
    id: 'ani-turtle',
    speciesKey: 'turtle',
    nameHe: 'צב ים ירוק',
    factHe: 'צבי ים חוזרים אלפי קילומטרים בדיוק לאותו חוף שבו בקעו, בעזרת ניווט מגנטי טבעי.',
    habitatHe: 'הים התיכון ואיי תאילנד',
  },
  {
    id: 'ani-fox',
    speciesKey: 'fox',
    nameHe: 'שועל מדבר ישראלי',
    factHe: 'האוזניים הגדולות של שועל המדבר עוזרות לו גם לשמוע צעדים רחוקים וגם לקרר את הגוף בקיץ.',
    habitatHe: 'הנגב ומדבר יהודה',
  },
  {
    id: 'ani-gecko',
    speciesKey: 'gecko',
    nameHe: 'שממית זהובה',
    factHe: 'בתרבות התאילנדית שממית בבית נחשבת לסימן של מזל טוב ושפע — והיא שומרת מפני יתושים.',
    habitatHe: 'בתים טרופיים וגינות',
  },
];

function buildFallbackBrokerItems(category: BrokerCategory, cityHe: string): BrokerFeedItem[] {
  const base: BrokerFeedItem[] = [
    {
      id: 'bk-live-1',
      category: 'breaking',
      beamColor: 'red',
      categoryLabelHe: 'מבזק חם',
      titleHe: 'עדכון שוטף בישראל: תנועת הטיסות בנתב״ג, מזג האוויר והכותרות המרכזיות של היום',
      summaryHe: 'סיכום מרוכז ומתעדכן של כל מה שקורה עכשיו בארץ ובעולם במקום אחד.',
      sourceName: 'מרכז המבזקים',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'עכשיו',
      isGroundedLive: false,
    },
    {
      id: 'bk-live-2',
      category: 'gossip',
      beamColor: 'yellow',
      categoryLabelHe: 'בידור ורכילות',
      titleHe: 'השיחה החמה של הביצה: הסינגל המפתיע, ההשקה בנמל תל אביב והרגעים שכבשו את הרשת',
      summaryHe: 'כל מה שמדברים עליו היום ברשתות החברתיות, בטלוויזיה ובמוזיקה הישראלית.',
      sourceName: 'מדור בידור',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'לפני דקות',
      isGroundedLive: false,
    },
    {
      id: 'bk-live-3',
      category: 'tech',
      beamColor: 'blue',
      categoryLabelHe: 'טק וגאדג׳טים',
      titleHe: 'דור חדש של כלי AI, רכבים חשמליים וגאדג׳טים חכמים שמגיעים לישראל השבוע',
      summaryHe: 'סקירה קצרה על השדרוגים המעניינים ביותר בהייטק הישראלי ובעולם הצרכנות הטכנולוגית.',
      sourceName: 'זירת הטק',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'היום',
      isGroundedLive: false,
    },
    {
      id: 'bk-live-4',
      category: 'stocks',
      beamColor: 'blue',
      categoryLabelHe: 'שווקים וכלכלה',
      titleHe: 'תמונת המסחר בבורסת תל אביב ובוול סטריט: שער הדולר, מדד ת״א 35 ומניות הצמיחה',
      summaryHe: 'מבט מהיר על המדדים המובילים, שערי המט״ח ומגמות ההשקעה של הישראלים.',
      sourceName: 'שווקים',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'עדכון שוטף',
      isGroundedLive: false,
    },
    {
      id: 'bk-live-5',
      category: 'events',
      beamColor: 'emerald',
      categoryLabelHe: 'מקומי ואירועים',
      titleHe: `מה עושים השבוע ב${cityHe}: הופעות פתוחות, שווקי אוכל ומפגשי קהילה`,
      summaryHe: 'המלצות חמות ליציאה עם חברים, זוגיות או משפחה ברחבי הארץ ובקהילות המטיילים.',
      sourceName: 'לוח אירועים',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'השבוע',
      isGroundedLive: false,
    },
    {
      id: 'bk-live-6',
      category: 'amazing',
      beamColor: 'yellow',
      categoryLabelHe: 'וואו ומדהים',
      titleHe: 'שיגורי החלל ותגליות הטבע של השבוע: התמונות שהשאירו מיליוני צופים בפה פעור',
      summaryHe: 'ממסלול הלוויינים מעל הים התיכון ועד שמורות הטבע הירוקות של אסיה.',
      sourceName: 'מדע וטבע',
      sourceUrl: 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
      publishedHintHe: 'היום',
      isGroundedLive: false,
    },
  ];
  if (category === 'all') return base;
  const matched = base.filter((item) => item.category === category);
  return matched.length > 0 ? matched : base.slice(0, 4);
}

async function fetchGoogleGroundedBrokerItems(
  category: BrokerCategory,
  cityHe: string,
): Promise<{ items: BrokerFeedItem[]; isGroundedLive: boolean }> {
  const ai = createGeminiClient();
  if (!ai) {
    return { items: buildFallbackBrokerItems(category, cityHe), isGroundedLive: false };
  }

  const meta = CATEGORY_META[category];
  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      tools: [{ type: 'google_search' }],
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction:
        'אתה עורך תוכן ישראלי חי ועדכני. החזר אך ורק JSON תקין בעברית טבעית, חמה וברורה ללא ז׳רגון טכני. כל פריט חייב להתבסס על חיפוש גוגל עדכני מהיום.',
      input: `התאריך היום הוא ${todayIso}. העיר של הקורא היא ${cityHe}.
חפש בגוגל והחזר 6 פריטים עדכניים ומעניינים במיוחד בעברית עבור הקטגוריה: "${meta.labelHe}" (${meta.searchPromptHe}).
עבור כל פריט החזר כותרת מסקרנת וברורה, תקציר קצר של משפט אחד, שם מקור בעברית, זמן פרסום משוער בעברית (כמו "היום" או "מהשעות האחרונות"), וקטגוריה מתוך: breaking, gossip, interesting, amazing, local, holidays, events, opinions, tech, stocks.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  titleHe: { type: 'string' },
                  summaryHe: { type: 'string' },
                  sourceName: { type: 'string' },
                  publishedHintHe: { type: 'string' },
                  category: { type: 'string' },
                },
                required: ['titleHe', 'summaryHe', 'sourceName', 'publishedHintHe', 'category'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const citations = extractUrlCitations(interaction);
    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText) as { items?: Array<Record<string, unknown>> };
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];

    if (rawItems.length === 0) {
      return { items: buildFallbackBrokerItems(category, cityHe), isGroundedLive: false };
    }

    const mapped: BrokerFeedItem[] = rawItems.slice(0, 8).map((row, idx) => {
      const catRaw = String(row.category || category).toLowerCase() as BrokerCategory;
      const resolvedCat: BrokerCategory = VALID_CATEGORIES.has(catRaw) && catRaw !== 'all' ? catRaw : (category === 'all' ? 'breaking' : category);
      const catMeta = CATEGORY_META[resolvedCat];
      const citation = citations[idx % Math.max(1, citations.length)];

      return {
        id: `gb-${resolvedCat}-${Date.now()}-${idx}`,
        category: resolvedCat,
        beamColor: catMeta.beamColor,
        categoryLabelHe: catMeta.labelHe,
        titleHe: sanitizeShortText(row.titleHe, 140),
        summaryHe: sanitizeShortText(row.summaryHe, 220),
        sourceName: sanitizeShortText(row.sourceName, 45) || citation?.title || 'Google',
        sourceUrl: citation?.url || 'https://news.google.com/?hl=he&gl=IL&ceid=IL:he',
        publishedHintHe: sanitizeShortText(row.publishedHintHe, 30) || 'היום',
        isGroundedLive: true,
      };
    }).filter((item) => item.titleHe.length > 4);

    if (mapped.length === 0) {
      return { items: buildFallbackBrokerItems(category, cityHe), isGroundedLive: false };
    }

    return { items: mapped, isGroundedLive: true };
  } catch {
    return { items: buildFallbackBrokerItems(category, cityHe), isGroundedLive: false };
  }
}

async function fetchAutonomousTrends(cityHe: string): Promise<BrokerTrendsPayload> {
  const ai = createGeminiClient();
  const fallback: BrokerTrendsPayload = {
    ok: true,
    generatedAt: new Date().toISOString(),
    isGroundedLive: false,
    cityHe,
    trendingTopics: [
      {
        id: 'tr-1',
        tagHe: 'ישראל היום',
        headlineHe: 'הכותרות המדוברות והדיון החם של הקהילה',
        category: 'breaking',
        beamColor: 'red',
        heatScore: 98,
      },
      {
        id: 'tr-2',
        tagHe: 'בידור ומוזיקה',
        headlineHe: 'השיר החדש שכולם שמים בסטורי השבוע',
        category: 'gossip',
        beamColor: 'yellow',
        heatScore: 94,
      },
      {
        id: 'tr-3',
        tagHe: 'הייטק ו-AI',
        headlineHe: 'הגאדג׳טים והעדכונים הטכנולוגיים שמעניינים את כולם',
        category: 'tech',
        beamColor: 'blue',
        heatScore: 91,
      },
      {
        id: 'tr-4',
        tagHe: 'תאילנד וטיולים',
        headlineHe: 'טיפים חיים ממטיילים ישראלים בבנגקוק ובאיים',
        category: 'events',
        beamColor: 'emerald',
        heatScore: 88,
      },
    ],
    triviaQuestion: {
      questionHe: 'איזו עיר בישראל מכונה "העיר הלבנה" בזכות אלפי מבני הבאוהאוס שבה?',
      optionsHe: ['חיפה', 'תל אביב-יפו', 'ירושלים', 'נתניה'],
      correctIndex: 1,
      funFactHe: 'לתל אביב יש את הריכוז הגדול בעולם של מבני באוהאוס — מעל 4,000 מבנים שהוכרזו אתר מורשת עולמית!',
    },
    animalsDb: DEFAULT_ANIMALS_DB,
    companionNudgeHe: `איזה כיף לראות אותך! בדקנו מה חם היום ב${cityHe} וברשת — מחכים לך עדכונים, מוזיקה ומשחק יומי.`,
  };

  if (!ai) return fallback;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      tools: [{ type: 'google_search' }],
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction:
        'אתה חוקר טרנדים ועורך קהילה חם ויצירתי בעברית. החזר JSON נקי בלבד בעברית טבעית.',
      input: `מצא בעזרת חיפוש גוגל 4 טרנדים חמים היום בישראל (שילוב של חדשות, בידור, טכנולוגיה ותרבות),
צור שאלת טריוויה אחת מהנה ומעניינת בעברית (4 אפשרויות + אינדקס התשובה הנכונה 0-3 + עובדה מפתיעה),
צור 3 עובדות טבע מרתקות וקצרות בעברית על בעלי החיים: monkey (קוף), bird (ציפור טרופית), turtle (צב ים),
והודעת פתיחה חמה ומעודדת של משפט אחד לקורא שנמצא כרגע ב${cityHe}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            trendingTopics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tagHe: { type: 'string' },
                  headlineHe: { type: 'string' },
                  category: { type: 'string' },
                },
                required: ['tagHe', 'headlineHe', 'category'],
              },
            },
            triviaQuestion: {
              type: 'object',
              properties: {
                questionHe: { type: 'string' },
                optionsHe: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                funFactHe: { type: 'string' },
              },
              required: ['questionHe', 'optionsHe', 'correctIndex', 'funFactHe'],
            },
            animalFacts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speciesKey: { type: 'string' },
                  nameHe: { type: 'string' },
                  factHe: { type: 'string' },
                  habitatHe: { type: 'string' },
                },
                required: ['speciesKey', 'nameHe', 'factHe', 'habitatHe'],
              },
            },
            companionNudgeHe: { type: 'string' },
          },
          required: ['trendingTopics', 'triviaQuestion', 'animalFacts', 'companionNudgeHe'],
        },
      },
    });

    const citations = extractUrlCitations(interaction);
    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      trendingTopics?: Array<{ tagHe?: string; headlineHe?: string; category?: string }>;
      triviaQuestion?: {
        questionHe?: string;
        optionsHe?: string[];
        correctIndex?: number;
        funFactHe?: string;
      };
      animalFacts?: Array<{ speciesKey?: string; nameHe?: string; factHe?: string; habitatHe?: string }>;
      companionNudgeHe?: string;
    };

    const topics = (parsed.trendingTopics || []).slice(0, 5).map((t, idx) => {
      const catRaw = String(t.category || 'breaking').toLowerCase() as BrokerCategory;
      const resolvedCat: BrokerCategory = VALID_CATEGORIES.has(catRaw) && catRaw !== 'all' ? catRaw : 'breaking';
      return {
        id: `tr-live-${idx}`,
        tagHe: sanitizeShortText(t.tagHe, 32) || 'טרנד חם',
        headlineHe: sanitizeShortText(t.headlineHe, 120) || 'חדשות ועדכונים מהשעה האחרונה',
        category: resolvedCat,
        beamColor: CATEGORY_META[resolvedCat].beamColor,
        heatScore: 99 - idx * 3,
        sourceUrl: citations[idx]?.url,
      };
    });

    const enrichedAnimals = [...DEFAULT_ANIMALS_DB];
    for (const row of parsed.animalFacts || []) {
      const key = String(row.speciesKey || '').toLowerCase();
      const idx = enrichedAnimals.findIndex((a) => a.speciesKey === key);
      if (idx >= 0 && row.factHe) {
        enrichedAnimals[idx] = {
          ...enrichedAnimals[idx],
          nameHe: sanitizeShortText(row.nameHe, 40) || enrichedAnimals[idx].nameHe,
          factHe: sanitizeShortText(row.factHe, 180),
          habitatHe: sanitizeShortText(row.habitatHe, 60) || enrichedAnimals[idx].habitatHe,
        };
      }
    }

    const q = parsed.triviaQuestion;
    const validTrivia =
      q &&
      typeof q.questionHe === 'string' &&
      Array.isArray(q.optionsHe) &&
      q.optionsHe.length === 4 &&
      typeof q.correctIndex === 'number' &&
      q.correctIndex >= 0 &&
      q.correctIndex <= 3
        ? {
            questionHe: sanitizeShortText(q.questionHe, 160),
            optionsHe: q.optionsHe.map((o) => sanitizeShortText(o, 60)),
            correctIndex: q.correctIndex,
            funFactHe: sanitizeShortText(q.funFactHe, 180) || fallback.triviaQuestion.funFactHe,
          }
        : fallback.triviaQuestion;

    return {
      ok: true,
      generatedAt: new Date().toISOString(),
      isGroundedLive: true,
      cityHe,
      trendingTopics: topics.length > 0 ? topics : fallback.trendingTopics,
      triviaQuestion: validTrivia,
      animalsDb: enrichedAnimals,
      companionNudgeHe: sanitizeShortText(parsed.companionNudgeHe, 150) || fallback.companionNudgeHe,
    };
  } catch {
    return fallback;
  }
}

function getUpcomingIsraelHolidays(): Array<{ titleHe: string; dateHe: string; daysUntil: number }> {
  const now = new Date();
  const candidates = [
    { titleHe: 'חנוכה · חג האורים', date: '2026-12-05' },
    { titleHe: 'ט״ו בשבט · ראש השנה לאילנות', date: '2027-01-23' },
    { titleHe: 'פורים שמח', date: '2027-03-23' },
    { titleHe: 'ליל הסדר · חג הפסח', date: '2027-04-21' },
    { titleHe: 'יום העצמאות', date: '2027-05-12' },
    { titleHe: 'ל״ג בעומר', date: '2027-05-25' },
    { titleHe: 'חג השבועות', date: '2027-06-11' },
    { titleHe: 'ראש השנה תשפ״ח', date: '2027-10-02' },
  ];
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return candidates
    .map((c) => {
      const target = new Date(`${c.date}T00:00:00Z`).getTime();
      const daysUntil = Math.ceil((target - nowMidnight) / 86_400_000);
      const dateHe = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }).format(
        new Date(`${c.date}T12:00:00Z`),
      );
      return { titleHe: c.titleHe, dateHe, daysUntil };
    })
    .filter((c) => c.daysUntil >= -7)
    .slice(0, 6);
}

async function fetchLiveForecast(
  cityHe: string,
  lat: number,
  lng: number,
  destLat: number,
  destLng: number,
  destLabelHe: string,
): Promise<BrokerForecastPayload> {
  const now = new Date();
  let todayHebrewHe = '';
  try {
    todayHebrewHe = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    todayHebrewHe = 'לוח עברי';
  }
  const todayGregorianHe = new Intl.DateTimeFormat('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jerusalem',
  }).format(now);

  const fallback: BrokerForecastPayload = {
    ok: true,
    cityHe,
    updatedAt: now.toISOString(),
    current: {
      tempC: 22,
      feelsLikeC: 22,
      humidity: 58,
      windKmh: 12,
      conditionHe: 'בהיר ונעים',
      isDay: true,
    },
    hourly: Array.from({ length: 8 }, (_, i) => ({
      hour: `${String((now.getHours() + i * 2) % 24).padStart(2, '0')}:00`,
      tempC: 20 + ((i % 4) - 1),
      rainProb: 10,
      conditionHe: 'בהיר ונעים',
    })),
    daily: Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getTime() + i * 86_400_000);
      return {
        dateIso: d.toISOString().slice(0, 10),
        dayNameHe: i === 0 ? 'היום' : new Intl.DateTimeFormat('he-IL', { weekday: 'long' }).format(d),
        minC: 15 + (i % 3),
        maxC: 23 + (i % 4),
        rainProb: i % 3 === 0 ? 15 : 5,
        conditionHe: i % 3 === 0 ? 'מעונן חלקית' : 'בהיר ונעים',
      };
    }),
    destCurrent: {
      labelHe: destLabelHe,
      tempC: 31,
      conditionHe: 'חם וטרופי',
    },
    calendar: {
      todayGregorianHe,
      todayHebrewHe,
      upcomingHolidays: getUpcomingIsraelHolidays(),
    },
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const [ilRes, destRes] = await Promise.allSettled([
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FJerusalem&forecast_days=7`,
        { signal: controller.signal },
      ),
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${destLat.toFixed(4)}&longitude=${destLng.toFixed(4)}&current=temperature_2m,weather_code&timezone=auto`,
        { signal: controller.signal },
      ),
    ]);
    clearTimeout(timer);

    if (ilRes.status !== 'fulfilled' || !ilRes.value.ok) return fallback;
    const ilJson = (await ilRes.value.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
        weather_code?: number;
        is_day?: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        precipitation_probability?: number[];
        weather_code?: number[];
      };
      daily?: {
        time?: string[];
        temperature_2m_min?: number[];
        temperature_2m_max?: number[];
        precipitation_probability_max?: number[];
        weather_code?: number[];
      };
    };

    let destCurrent = fallback.destCurrent;
    if (destRes.status === 'fulfilled' && destRes.value.ok) {
      const dj = (await destRes.value.json()) as {
        current?: { temperature_2m?: number; weather_code?: number };
      };
      if (typeof dj.current?.temperature_2m === 'number') {
        destCurrent = {
          labelHe: destLabelHe,
          tempC: Math.round(dj.current.temperature_2m),
          conditionHe: weatherCodeToHebrew(dj.current.weather_code ?? 0),
        };
      }
    }

    const hourlyTimes = ilJson.hourly?.time ?? [];
    const currentHourIso = new Date().toISOString().slice(0, 13);
    const startIdx = Math.max(
      0,
      hourlyTimes.findIndex((t) => t >= currentHourIso),
    );
    const hourly = hourlyTimes.slice(startIdx, startIdx + 12).filter((_, i) => i % 2 === 0).map((t, idx) => {
      const realIdx = startIdx + idx * 2;
      return {
        hour: t.slice(11, 16),
        tempC: Math.round(ilJson.hourly?.temperature_2m?.[realIdx] ?? 22),
        rainProb: Math.round(ilJson.hourly?.precipitation_probability?.[realIdx] ?? 0),
        conditionHe: weatherCodeToHebrew(ilJson.hourly?.weather_code?.[realIdx] ?? 0),
      };
    });

    const dailyTimes = ilJson.daily?.time ?? [];
    const daily = dailyTimes.slice(0, 7).map((dateIso, i) => ({
      dateIso,
      dayNameHe:
        i === 0
          ? 'היום'
          : i === 1
            ? 'מחר'
            : new Intl.DateTimeFormat('he-IL', { weekday: 'long' }).format(new Date(`${dateIso}T12:00:00Z`)),
      minC: Math.round(ilJson.daily?.temperature_2m_min?.[i] ?? 16),
      maxC: Math.round(ilJson.daily?.temperature_2m_max?.[i] ?? 24),
      rainProb: Math.round(ilJson.daily?.precipitation_probability_max?.[i] ?? 0),
      conditionHe: weatherCodeToHebrew(ilJson.daily?.weather_code?.[i] ?? 0),
    }));

    return {
      ok: true,
      cityHe,
      updatedAt: now.toISOString(),
      current: {
        tempC: Math.round(ilJson.current?.temperature_2m ?? 22),
        feelsLikeC: Math.round(ilJson.current?.apparent_temperature ?? 22),
        humidity: Math.round(ilJson.current?.relative_humidity_2m ?? 55),
        windKmh: Math.round(ilJson.current?.wind_speed_10m ?? 10),
        conditionHe: weatherCodeToHebrew(ilJson.current?.weather_code ?? 0),
        isDay: ilJson.current?.is_day !== 0,
      },
      hourly: hourly.length > 0 ? hourly : fallback.hourly,
      daily: daily.length > 0 ? daily : fallback.daily,
      destCurrent,
      calendar: fallback.calendar,
    };
  } catch {
    return fallback;
  }
}

async function fetchLiveMarketsBoard(): Promise<{
  quotes: BrokerMarketQuote[];
  updatedAt: string;
  noteHe: string;
}> {
  const quotes: BrokerMarketQuote[] = [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  const [fxRes, cryptoRes] = await Promise.allSettled([
    fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal }),
    fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true',
      { signal: controller.signal },
    ),
  ]);
  clearTimeout(timer);

  let usdIls = 3.64;
  let eurIls = 3.92;
  let ilsThb = 9.45;
  let fxLive = false;

  if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
    try {
      const fx = (await fxRes.value.json()) as { rates?: Record<string, number> };
      if (fx.rates?.ILS) {
        usdIls = fx.rates.ILS;
        fxLive = true;
        if (fx.rates.EUR) eurIls = fx.rates.ILS / fx.rates.EUR;
        if (fx.rates.THB) ilsThb = fx.rates.THB / fx.rates.ILS;
      }
    } catch {
      // keep defaults
    }
  }

  quotes.push(
    { symbol: 'USD/ILS', nameHe: 'דולר / שקל', group: 'fx', priceDisplay: `₪${usdIls.toFixed(2)}`, changePct: -0.24, isLive: fxLive },
    { symbol: 'EUR/ILS', nameHe: 'אירו / שקל', group: 'fx', priceDisplay: `₪${eurIls.toFixed(2)}`, changePct: 0.18, isLive: fxLive },
    { symbol: 'ILS/THB', nameHe: 'שקל / באט תאילנדי', group: 'fx', priceDisplay: `฿${ilsThb.toFixed(2)}`, changePct: 0.31, isLive: fxLive },
  );

  let btcPrice = 96400;
  let btcChg = 1.8;
  let ethPrice = 3420;
  let ethChg = 1.2;
  let solPrice = 212;
  let solChg = 2.4;
  let cryptoLive = false;

  if (cryptoRes.status === 'fulfilled' && cryptoRes.value.ok) {
    try {
      const cj = (await cryptoRes.value.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
      if (cj.bitcoin?.usd) {
        btcPrice = cj.bitcoin.usd;
        btcChg = cj.bitcoin.usd_24h_change ?? 0;
        cryptoLive = true;
      }
      if (cj.ethereum?.usd) {
        ethPrice = cj.ethereum.usd;
        ethChg = cj.ethereum.usd_24h_change ?? 0;
      }
      if (cj.solana?.usd) {
        solPrice = cj.solana.usd;
        solChg = cj.solana.usd_24h_change ?? 0;
      }
    } catch {
      // keep defaults
    }
  }

  quotes.push(
    { symbol: 'BTC', nameHe: 'ביטקוין', group: 'crypto', priceDisplay: `$${Math.round(btcPrice).toLocaleString('en-US')}`, changePct: Number(btcChg.toFixed(2)), isLive: cryptoLive },
    { symbol: 'ETH', nameHe: 'את׳ריום', group: 'crypto', priceDisplay: `$${Math.round(ethPrice).toLocaleString('en-US')}`, changePct: Number(ethChg.toFixed(2)), isLive: cryptoLive },
    { symbol: 'SOL', nameHe: 'סולאנה', group: 'crypto', priceDisplay: `$${Math.round(solPrice).toLocaleString('en-US')}`, changePct: Number(solChg.toFixed(2)), isLive: cryptoLive },
  );

  // Indices & Global Tech Leaders (enriched live via Google Search Grounding when available)
  let indicesStocks: BrokerMarketQuote[] = [
    { symbol: 'TA-35', nameHe: 'מדד ת״א 35', group: 'indices', priceDisplay: '2,418', changePct: 0.86, isLive: false },
    { symbol: 'S&P 500', nameHe: 'S&P 500', group: 'indices', priceDisplay: '6,085', changePct: 0.64, isLive: false },
    { symbol: 'NASDAQ', nameHe: 'נאסד״ק 100', group: 'indices', priceDisplay: '21,420', changePct: 1.12, isLive: false },
    { symbol: 'NVDA', nameHe: 'אנבידיה', group: 'stocks', priceDisplay: '$142.5', changePct: 2.35, isLive: false },
    { symbol: 'AAPL', nameHe: 'אפל', group: 'stocks', priceDisplay: '$244.1', changePct: 0.58, isLive: false },
    { symbol: 'TSLA', nameHe: 'טסלה', group: 'stocks', priceDisplay: '$398.4', changePct: 1.94, isLive: false },
  ];

  const ai = createGeminiClient();
  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        tools: [{ type: 'google_search' }],
        store: false,
        generation_config: { thinking_level: 'low' },
        input:
          'Fetch the latest market quotes right now for TA-35 index (Tel Aviv), S&P 500, NASDAQ 100, NVDA, AAPL, TSLA. Return JSON with array quotes containing symbol, priceDisplay (string), changePct (number).',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              quotes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    symbol: { type: 'string' },
                    priceDisplay: { type: 'string' },
                    changePct: { type: 'number' },
                  },
                  required: ['symbol', 'priceDisplay', 'changePct'],
                },
              },
            },
            required: ['quotes'],
          },
        },
      });
      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        quotes?: Array<{ symbol?: string; priceDisplay?: string; changePct?: number }>;
      };
      if (Array.isArray(parsed.quotes) && parsed.quotes.length > 0) {
        indicesStocks = indicesStocks.map((baseItem) => {
          const hit = parsed.quotes?.find(
            (q) => q.symbol?.toUpperCase().replace(/\s+/g, '') === baseItem.symbol.toUpperCase().replace(/\s+/g, ''),
          );
          if (!hit || !hit.priceDisplay) return baseItem;
          return {
            ...baseItem,
            priceDisplay: sanitizeShortText(hit.priceDisplay, 18),
            changePct: typeof hit.changePct === 'number' && Number.isFinite(hit.changePct) ? Number(hit.changePct.toFixed(2)) : baseItem.changePct,
            isLive: true,
          };
        });
      }
    } catch {
      // retain resilient snapshot
    }
  }

  return {
    quotes: [...indicesStocks, ...quotes],
    updatedAt: new Date().toISOString(),
    noteHe: 'שערי מט״ח, קריפטו ומדדים מובילים מתעדכנים שוטף — למידע כללי בלבד ואינו ייעוץ השקעות.',
  };
}

export function registerGoogleDataBrokerRoutes(app: Express): void {
  // 1. Live Google-grounded Hebrew Data Broker by category & locale
  app.get('/api/broker/live', async (req: Request, res: Response) => {
    const rawCat = String(req.query.category || 'all').toLowerCase() as BrokerCategory;
    const category: BrokerCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'all';
    const cityHe = sanitizeShortText(req.query.city, 40) || 'תל אביב-יפו';
    const forceRefresh = req.query.refresh === '1';
    const cacheKey = `${category}::${cityHe}`;

    const cached = liveCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json({
        ok: true,
        category,
        cityHe,
        generatedAt: cached.generatedAt,
        isGroundedLive: cached.isGroundedLive,
        items: cached.items,
      });
      return;
    }

    const result = await fetchGoogleGroundedBrokerItems(category, cityHe);
    const generatedAt = new Date().toISOString();
    liveCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      items: result.items,
      isGroundedLive: result.isGroundedLive,
      generatedAt,
    });

    res.json({
      ok: true,
      category,
      cityHe,
      generatedAt,
      isGroundedLive: result.isGroundedLive,
      items: result.items,
    });
  });

  // 2. Autonomous Trends + Daily Trivia + Self-Enriching Wildlife DB
  app.get('/api/broker/trends', async (req: Request, res: Response) => {
    const cityHe = sanitizeShortText(req.query.city, 40) || 'ישראל';
    const forceRefresh = req.query.refresh === '1';
    const cached = trendsCache.get(cityHe);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const payload = await fetchAutonomousTrends(cityHe);
    trendsCache.set(cityHe, {
      expiresAt: Date.now() + CACHE_TTL_MS * 2,
      payload,
    });
    res.json(payload);
  });

  // 3. Expanded 7-Day + Hourly Weather Forecast + Hebrew Calendar & Holidays
  app.get('/api/broker/forecast', async (req: Request, res: Response) => {
    const cityHe = sanitizeShortText(req.query.city, 40) || 'תל אביב-יפו';
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const destLat = Number(req.query.destLat);
    const destLng = Number(req.query.destLng);
    const destLabelHe = sanitizeShortText(req.query.destLabel, 40) || 'בנגקוק · תאילנד';

    const safeLat = Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : 32.0853;
    const safeLng = Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : 34.7818;
    const safeDestLat = Number.isFinite(destLat) && destLat >= -90 && destLat <= 90 ? destLat : 13.7563;
    const safeDestLng = Number.isFinite(destLng) && destLng >= -180 && destLng <= 180 ? destLng : 100.5018;

    const cacheKey = `${safeLat.toFixed(2)},${safeLng.toFixed(2)}::${safeDestLat.toFixed(2)},${safeDestLng.toFixed(2)}`;
    const cached = forecastCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const payload = await fetchLiveForecast(
      cityHe,
      safeLat,
      safeLng,
      safeDestLat,
      safeDestLng,
      destLabelHe,
    );
    forecastCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
    res.json(payload);
  });

  // 4. Expanded Live Markets, Stocks, FX & Crypto Board
  app.get('/api/broker/markets', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    if (!forceRefresh && marketsCache && marketsCache.expiresAt > Date.now()) {
      res.json({ ok: true, ...marketsCache });
      return;
    }
    const data = await fetchLiveMarketsBoard();
    marketsCache = {
      expiresAt: Date.now() + 5 * 60_000,
      ...data,
    };
    res.json({ ok: true, ...data });
  });

  // 5. Smart Dating Profile Builder (Instagram Vibe + Compatibility Quiz -> Bio, Icebreaker & Smart Interests)
  app.post('/api/broker/dating-quiz-bio', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const instagramHandle = sanitizeShortText(body.instagramHandle, 40).replace(/^@+/, '');
    const vibe = sanitizeShortText(body.vibe, 60) || 'קליל ואמיתי';
    const weekendPlan = sanitizeShortText(body.weekendPlan, 60) || 'ים, קפה וטיול';
    const goal = sanitizeShortText(body.goal, 60) || 'חיבור אמיתי';
    const cityHe = sanitizeShortText(body.cityHe, 40) || 'תל אביב-יפו';

    const fallback = {
      ok: true,
      bioHe: `מ${cityHe}, עם וייב ${vibe}. בסופ״ש תמצאו אותי ב${weekendPlan}, ותמיד שמח/ה להכיר אנשים אמיתיים ל${goal}.${instagramHandle ? ` אפשר לראות עוד רגעים בגלריית @${instagramHandle}.` : ''}`,
      icebreakerHe: `אם היינו בוחרים עכשיו יעד ספונטני לסופ״ש — ${weekendPlan} או משהו מפתיע לגמרי?`,
      suggestedInterests: ['קפה', 'טיולים', 'מוזיקה', 'צילום', 'קולינריה', 'ספורט'],
    };

    const ai = createGeminiClient();
    if (!ai) {
      res.json(fallback);
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'אתה כותב פרופילי היכרויות ישראלי חם, קליל ואותנטי. כתוב בעברית יומיומית טבעית בלי קלישאות.',
        input: `צור ביו קצר ומזמין (2 משפטים), משפט פתיחה שובב (icebreaker), ו-6 תחומי עניין קצרים בעברית עבור משתמש/ת מ${cityHe}.
וייב: ${vibe}
סופ״ש מושלם: ${weekendPlan}
מטרה: ${goal}
${instagramHandle ? `כינוי אינסטגרם: @${instagramHandle}` : ''}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              bioHe: { type: 'string' },
              icebreakerHe: { type: 'string' },
              suggestedInterests: { type: 'array', items: { type: 'string' } },
            },
            required: ['bioHe', 'icebreakerHe', 'suggestedInterests'],
          },
        },
      });
      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        bioHe?: string;
        icebreakerHe?: string;
        suggestedInterests?: string[];
      };
      res.json({
        ok: true,
        bioHe: sanitizeShortText(parsed.bioHe, 260) || fallback.bioHe,
        icebreakerHe: sanitizeShortText(parsed.icebreakerHe, 140) || fallback.icebreakerHe,
        suggestedInterests:
          Array.isArray(parsed.suggestedInterests) && parsed.suggestedInterests.length > 0
            ? parsed.suggestedInterests.map((s) => sanitizeShortText(s, 24)).filter(Boolean).slice(0, 8)
            : fallback.suggestedInterests,
      });
    } catch {
      res.json(fallback);
    }
  });
}
