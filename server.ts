import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  getSeoImagesForSubsite,
  SEO_ARTICLE_ENTRIES,
} from './src/data/seoCatalog.ts';
import {
  buildAiTxt,
  buildArticlesSitemapXml,
  buildForumsSitemapXml,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildMediaSitemapXml,
  buildMultiEngineRobotsTxt,
  buildSitemapIndexXml,
  createPartnerStore,
  createRoleGuards,
  extractBearerToken,
  injectHebrewSeoIntoHtml,
  verifyFirebaseIdToken,
  type AuthenticatedRequest,
  type TokenVerifierFn,
} from './src/server/authAndSeo.ts';
import { SCHOOLSUX_CATALOG_SNAPSHOT } from './src/data/schoolSuxSnapshot.ts';
import { runFullSecurityAudit } from './src/server/securityAuditEngine.ts';
import { registerGoogleDataBrokerRoutes } from './src/server/googleDataBroker.ts';
import { registerGrowthRoutes } from './src/server/growthRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type RssSourceId =
  | 'ynet'
  | 'calcalist'
  | 'walla'
  | 'google'
  | 'geektime'
  | 'kan'
  | 'globes'
  | 'timeout';
type RssTopicId =
  | 'tabloids'
  | 'music_celebs'
  | 'economy'
  | 'invest_tech'
  | 'unboxing_influencers'
  | 'parasha_barmitzvah';
type RssVerticalSubsite =
  | 'forum'
  | 'proud'
  | 'nightlife'
  | 'partners'
  | 'jobs'
  | 'stage'
  | 'ask'
  | 'tips'
  | 'meme'
  | 'sector51';

const TOPIC_LABELS_HE: Record<RssTopicId, string> = {
  tabloids: 'צהובונים ורכילות',
  music_celebs: 'מוזיקה וסלבס',
  economy: 'כלכלה ושווקים',
  invest_tech: 'השקעות וטכנולוגיה',
  unboxing_influencers: 'אנבוקסינג ומשפיענים',
  parasha_barmitzvah: 'פרשת השבוע ובר מצווה',
};

interface RssFeedConfig {
  feedKey: string;
  id: RssSourceId;
  topicId: RssTopicId;
  nameHe: string;
  url: string;
  siteUrl: string;
  categoryHe: string;
  defaultSubsite?: RssVerticalSubsite;
}

interface RssArticle {
  id: string;
  sourceId: RssSourceId;
  sourceName: string;
  topicId: RssTopicId;
  topicLabelHe: string;
  title: string;
  summary: string;
  link: string;
  publishedAt: string;
  categoryHe: string;
  isLive?: boolean;
  clusterSources?: string[];
  sourceCount?: number;
  detectedCity?: string;
  targetSubsite?: RssVerticalSubsite;
}

function buildGoogleNewsHeRssUrl(queryHe: string): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(`${queryHe} when:2d`)}&hl=he&gl=IL&ceid=IL:he`;
}

const RSS_FEEDS: readonly RssFeedConfig[] = [
  // 1. Tabloids, Nightlife & Gossip (צהובונים, חיי לילה ורכילות)
  {
    feedKey: 'walla-celebs',
    id: 'walla',
    topicId: 'tabloids',
    nameHe: 'וואלה סלבס',
    url: 'https://rss.walla.co.il/feed/22',
    siteUrl: 'https://celebs.walla.co.il',
    categoryHe: 'רכילות וביצה',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'timeout-tlv',
    id: 'timeout',
    topicId: 'tabloids',
    nameHe: 'Time Out תל אביב',
    url: 'https://timeout.co.il/feed/',
    siteUrl: 'https://timeout.co.il',
    categoryHe: 'תרבות וחיי לילה',
    defaultSubsite: 'nightlife',
  },
  {
    feedKey: 'google-tabloids',
    id: 'google',
    topicId: 'tabloids',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(רכילות OR פפרצי OR סלבס OR גאווה OR ליין מסיבות)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'צהובונים ותרבות',
    defaultSubsite: 'nightlife',
  },
  // 2. Music, Events & Celebrities (מוזיקה, הופעות וסלבס)
  {
    feedKey: 'ynet-culture',
    id: 'ynet',
    topicId: 'music_celebs',
    nameHe: 'ynet תרבות',
    url: 'https://www.ynet.co.il/Integration/StoryRss538.xml',
    siteUrl: 'https://www.ynet.co.il/entertainment',
    categoryHe: 'מוזיקה ובידור',
    defaultSubsite: 'stage',
  },
  {
    feedKey: 'walla-culture',
    id: 'walla',
    topicId: 'music_celebs',
    nameHe: 'וואלה תרבות',
    url: 'https://rss.walla.co.il/feed/4',
    siteUrl: 'https://e.walla.co.il',
    categoryHe: 'מוזיקה וסלבס',
    defaultSubsite: 'nightlife',
  },
  {
    feedKey: 'kan-culture-news',
    id: 'kan',
    topicId: 'music_celebs',
    nameHe: 'כאן 11',
    url: 'https://www.kan.org.il/rss/news',
    siteUrl: 'https://www.kan.org.il',
    categoryHe: 'חדשות ותרבות',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'google-music',
    id: 'google',
    topicId: 'music_celebs',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(מוזיקה ישראלית OR הופעה OR אלבום חדש OR פסטיבל OR תרבות גאה)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'מוזיקה והופעות',
    defaultSubsite: 'nightlife',
  },
  // 3. Economy, Jobs & Markets (כלכלה, תעסוקה ושווקים)
  {
    feedKey: 'calcalist-economy',
    id: 'calcalist',
    topicId: 'economy',
    nameHe: 'כלכליסט',
    url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml',
    siteUrl: 'https://www.calcalist.co.il',
    categoryHe: 'כלכלה ושווקים',
    defaultSubsite: 'jobs',
  },
  {
    feedKey: 'globes-economy',
    id: 'globes',
    topicId: 'economy',
    nameHe: 'גלובס',
    url: 'https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2',
    siteUrl: 'https://www.globes.co.il',
    categoryHe: 'כלכלה ועסקים',
    defaultSubsite: 'jobs',
  },
  {
    feedKey: 'ynet-economy',
    id: 'ynet',
    topicId: 'economy',
    nameHe: 'ynet כלכלה',
    url: 'https://www.ynet.co.il/Integration/StoryRss6.xml',
    siteUrl: 'https://www.ynet.co.il/economy',
    categoryHe: 'צרכנות ונדל״ן',
    defaultSubsite: 'ask',
  },
  {
    feedKey: 'walla-finance',
    id: 'walla',
    topicId: 'economy',
    nameHe: 'וואלה כסף',
    url: 'https://rss.walla.co.il/feed/3',
    siteUrl: 'https://finance.walla.co.il',
    categoryHe: 'כסף ומשק',
    defaultSubsite: 'jobs',
  },
  {
    feedKey: 'google-jobs-travel',
    id: 'google',
    topicId: 'economy',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(דרושים OR הייטק גיוס OR טיסות תאילנד OR צרכנות ישראל)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'תעסוקה וצרכנות',
    defaultSubsite: 'jobs',
  },
  // 4. Investments & Technology (השקעות, AI וטכנולוגיה)
  {
    feedKey: 'geektime-tech',
    id: 'geektime',
    topicId: 'invest_tech',
    nameHe: 'גיקטיים',
    url: 'https://www.geektime.co.il/feed/',
    siteUrl: 'https://www.geektime.co.il',
    categoryHe: 'הייטק, סייבר ו-AI',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'globes-tech',
    id: 'globes',
    topicId: 'invest_tech',
    nameHe: 'גלובס טק',
    url: 'https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=594',
    siteUrl: 'https://www.globes.co.il/news/home.aspx?fid=594',
    categoryHe: 'טכנולוגיה ושווקים',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'calcalist-tech',
    id: 'calcalist',
    topicId: 'invest_tech',
    nameHe: 'כלכליסט טק',
    url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-3778,00.xml',
    siteUrl: 'https://www.calcalist.co.il/calcalistech',
    categoryHe: 'הייטק והשקעות',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'ynet-digital',
    id: 'ynet',
    topicId: 'invest_tech',
    nameHe: 'ynet דיגיטל',
    url: 'https://www.ynet.co.il/Integration/StoryRss544.xml',
    siteUrl: 'https://www.ynet.co.il/digital',
    categoryHe: 'טכנולוגיה ו-AI',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'google-invest-tech',
    id: 'google',
    topicId: 'invest_tech',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(השקעות OR בורסה OR בינה מלאכותית OR סטארטאפ OR רכב חשמלי)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'שוק ההון וטק',
    defaultSubsite: 'sector51',
  },
  // 5. Unboxing, Creators & Influencers (אנבוקסינג ומשפיענים)
  {
    feedKey: 'walla-tech',
    id: 'walla',
    topicId: 'unboxing_influencers',
    nameHe: 'וואלה טכנולוגיה',
    url: 'https://rss.walla.co.il/feed/6',
    siteUrl: 'https://tech.walla.co.il',
    categoryHe: 'גאדג׳טים וסקירות',
    defaultSubsite: 'forum',
  },
  {
    feedKey: 'google-unboxing',
    id: 'google',
    topicId: 'unboxing_influencers',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(משפיענים OR טיקטוק OR יוטיוב OR גיימינג OR אנבוקסינג)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'אנבוקסינג ורשת',
    defaultSubsite: 'meme',
  },
  // 6. Parashat HaShavua & Bar Mitzvah (פרשת השבוע והכנה לבר מצווה)
  {
    feedKey: 'google-parasha',
    id: 'google',
    topicId: 'parasha_barmitzvah',
    nameHe: 'Google News',
    url: buildGoogleNewsHeRssUrl('(פרשת השבוע OR בר מצווה OR זמני שבת)'),
    siteUrl: 'https://news.google.com',
    categoryHe: 'פרשת השבוע ומסורת',
    defaultSubsite: 'tips',
  },
];

function getCuratedTopicArticles(): RssArticle[] {
  const now = Date.now();
  return [
    // Tabloids & Gossip
    {
      id: 'curated-tab-1',
      sourceId: 'walla',
      sourceName: 'וואלה סלבס',
      topicId: 'tabloids',
      topicLabelHe: TOPIC_LABELS_HE.tabloids,
      title: 'מאחורי הקלעים של ההשקה בתל אביב: מי הגיעו ביחד ומי הפתיעו בלוק חדש?',
      summary: 'כל הרגעים שנתפסו במצלמות הפפרצי באירוע השטיח האדום שנערך אמש בנמל תל אביב.',
      link: 'https://celebs.walla.co.il',
      publishedAt: new Date(now - 22 * 60_000).toISOString(),
      categoryHe: 'רכילות וביצה',
      isLive: false,
    },
    {
      id: 'curated-tab-2',
      sourceId: 'ynet',
      sourceName: 'ynet פלוס',
      topicId: 'tabloids',
      topicLabelHe: TOPIC_LABELS_HE.tabloids,
      title: 'הדרמה ברשתות החברתיות: הסטורי שהצית ויכוח סוער בין כוכבי הריאליטי',
      summary: 'שעות אחרי שידור הפרק האחרון, התגובות החריפות באינסטגרם ממשיכות לזרום ללא הפסקה.',
      link: 'https://www.ynet.co.il/pplus',
      publishedAt: new Date(now - 54 * 60_000).toISOString(),
      categoryHe: 'צהובונים',
      isLive: false,
    },
    {
      id: 'curated-tab-3',
      sourceId: 'google',
      sourceName: 'Google News',
      topicId: 'tabloids',
      topicLabelHe: TOPIC_LABELS_HE.tabloids,
      title: 'חופשה חלומית או שיתוף פעולה מסחרי? הכוכבים שטסו השבוע ליעד המפתיע באירופה',
      summary: 'הצצה לחופשות הסלבס המדוברות ביותר של השבוע והתגובות של העוקבים.',
      link: 'https://news.google.com',
      publishedAt: new Date(now - 95 * 60_000).toISOString(),
      categoryHe: 'רכילות',
      isLive: false,
    },
    // Music & Celebrities
    {
      id: 'curated-mus-1',
      sourceId: 'ynet',
      sourceName: 'ynet תרבות',
      topicId: 'music_celebs',
      topicLabelHe: TOPIC_LABELS_HE.music_celebs,
      title: 'סינגל חדש וסיבוב הופעות חורף: לוח ההופעות החם בישראל לחודשים הקרובים',
      summary: 'מהיכל מנורה ועד זאפה וקיסריה — כל ההכרזות המוזיקליות, שיתופי הפעולה והשירים שכבשו את הפלייליסט.',
      link: 'https://www.ynet.co.il/entertainment',
      publishedAt: new Date(now - 18 * 60_000).toISOString(),
      categoryHe: 'מוזיקה והופעות',
      isLive: false,
    },
    {
      id: 'curated-mus-2',
      sourceId: 'walla',
      sourceName: 'וואלה תרבות',
      topicId: 'music_celebs',
      topicLabelHe: TOPIC_LABELS_HE.music_celebs,
      title: 'מצעד השירים המושמעים ביותר בספוטיפיי ויוטיוב ישראל השבוע',
      summary: 'איזה דואט ישראלי זינק למקום הראשון בתוך 48 שעות ואילו זמרים בינלאומיים שומרים על הצמרת?',
      link: 'https://e.walla.co.il',
      publishedAt: new Date(now - 48 * 60_000).toISOString(),
      categoryHe: 'מוזיקה וסלבס',
      isLive: false,
    },
    {
      id: 'curated-mus-3',
      sourceId: 'google',
      sourceName: 'Google News',
      topicId: 'music_celebs',
      topicLabelHe: TOPIC_LABELS_HE.music_celebs,
      title: 'מאחורי הקלעים של הצילומים לסדרה החדשה: הקאסט המלא נחשף לראשונה',
      summary: 'שחקנים מובילים ומוזיקאים מוכרים מתאחדים להפקה מקורית שתעלה בעונה הקרובה.',
      link: 'https://news.google.com',
      publishedAt: new Date(now - 110 * 60_000).toISOString(),
      categoryHe: 'טלוויזיה ובידור',
      isLive: false,
    },
    // Economy
    {
      id: 'curated-eco-1',
      sourceId: 'calcalist',
      sourceName: 'כלכליסט',
      topicId: 'economy',
      topicLabelHe: TOPIC_LABELS_HE.economy,
      title: 'מבט על המשק: לאן הולכים מחירי הדיור, הריבית ויוקר סל הקניות בחודשים הקרובים?',
      summary: 'ניתוח נתוני הלמ״ס, הערכות כלכלנים ראשיים והשפעת שערי המט״ח על משקי הבית בישראל.',
      link: 'https://www.calcalist.co.il',
      publishedAt: new Date(now - 15 * 60_000).toISOString(),
      categoryHe: 'כלכלה ושווקים',
      isLive: false,
    },
    {
      id: 'curated-eco-2',
      sourceId: 'ynet',
      sourceName: 'ynet כלכלה',
      topicId: 'economy',
      topicLabelHe: TOPIC_LABELS_HE.economy,
      title: 'השוואת עמלות בנקים, ביטוח רכב וחבילות סלולר וסיבים: איפה חוסכים הכי הרבה?',
      summary: 'מדריך צרכנות מעודכן לבדיקת החשבונות החודשיים והפחתת הוצאות קבועות למשפחה.',
      link: 'https://www.ynet.co.il/economy',
      publishedAt: new Date(now - 64 * 60_000).toISOString(),
      categoryHe: 'צרכנות',
      isLive: false,
    },
    {
      id: 'curated-eco-3',
      sourceId: 'walla',
      sourceName: 'וואלה כסף',
      topicId: 'economy',
      topicLabelHe: TOPIC_LABELS_HE.economy,
      title: 'שינויים בשוק התעסוקה והשכר: הענפים שבהם הביקוש לעובדים ממשיך לעלות',
      summary: 'סקירה מעודכנת של תנאי ההעסקה, הטבות מס ושעות עבודה היברידיות במשק הישראלי.',
      link: 'https://finance.walla.co.il',
      publishedAt: new Date(now - 125 * 60_000).toISOString(),
      categoryHe: 'שוק העבודה',
      isLive: false,
    },
    // Investments & Technology
    {
      id: 'curated-inv-1',
      sourceId: 'calcalist',
      sourceName: 'כלכליסט טק',
      topicId: 'invest_tech',
      topicLabelHe: TOPIC_LABELS_HE.invest_tech,
      title: 'וול סטריט ותל אביב: מניות ה-AI, שבבים ותעודות הסל שמרכזות את עניין המשקיעים',
      summary: 'סקירת מגמות בשוק ההון, גיוסי סטארטאפים ישראליים בתחומי סייבר ובינה מלאכותית ותשואות מדדים.',
      link: 'https://www.calcalist.co.il/calcalistech',
      publishedAt: new Date(now - 28 * 60_000).toISOString(),
      categoryHe: 'השקעות והייטק',
      isLive: false,
    },
    {
      id: 'curated-inv-2',
      sourceId: 'ynet',
      sourceName: 'ynet דיגיטל',
      topicId: 'invest_tech',
      topicLabelHe: TOPIC_LABELS_HE.invest_tech,
      title: 'כלי ה-AI והענן החדשים שמשנים את זרימת העבודה של מפתחים, מעצבים ועסקים קטנים',
      summary: 'השוואה פרקטית בין עדכוני המודלים החדשים, עלויות מנוי והגנת פרטיות בנתונים ארגוניים.',
      link: 'https://www.ynet.co.il/digital',
      publishedAt: new Date(now - 72 * 60_000).toISOString(),
      categoryHe: 'טכנולוגיה ו-AI',
      isLive: false,
    },
    {
      id: 'curated-inv-3',
      sourceId: 'google',
      sourceName: 'Google News',
      topicId: 'invest_tech',
      topicLabelHe: TOPIC_LABELS_HE.invest_tech,
      title: 'קרנות כספיות מול מדד S&P 500: איך משקיעים ישראלים מפזרים סיכונים השנה?',
      summary: 'סקירה כללית של אפיקי השקעה פופולריים, דמי ניהול ומיסוי רווחי הון למשקיע העצמאי.',
      link: 'https://news.google.com',
      publishedAt: new Date(now - 135 * 60_000).toISOString(),
      categoryHe: 'שוק ההון',
      isLive: false,
    },
    // Unboxing & Influencers
    {
      id: 'curated-unb-1',
      sourceId: 'walla',
      sourceName: 'וואלה טכנולוגיה',
      topicId: 'unboxing_influencers',
      topicLabelHe: TOPIC_LABELS_HE.unboxing_influencers,
      title: 'אנבוקסינג ומבחן מהיר: סמארטפון הדגל החדש, אוזניות סינון רעשים וקונסולת הגיימינג הניידת',
      summary: 'מה באמת יש בתוך הקופסה, איך המצלמה מתפקדת בתנאי לילה והאם השדרוג שווה את המחיר בישראל?',
      link: 'https://tech.walla.co.il',
      publishedAt: new Date(now - 25 * 60_000).toISOString(),
      categoryHe: 'אנבוקסינג וגאדג׳טים',
      isLive: false,
    },
    {
      id: 'curated-unb-2',
      sourceId: 'google',
      sourceName: 'Google News',
      topicId: 'unboxing_influencers',
      topicLabelHe: TOPIC_LABELS_HE.unboxing_influencers,
      title: 'יוצרי התוכן והמשפיענים הישראלים שכובשים את טיקטוק ויוטיוב עם סקירות ו-Hauls',
      summary: 'מציוד סטאפ לגיימרים ועד מוצרי ביוטי ואופנה — הטרנדים הוויראליים שגורמים למוצרים להיגמר מהמדפים.',
      link: 'https://news.google.com',
      publishedAt: new Date(now - 58 * 60_000).toISOString(),
      categoryHe: 'משפיענים ורשת',
      isLive: false,
    },
    {
      id: 'curated-unb-3',
      sourceId: 'ynet',
      sourceName: 'ynet דיגיטל',
      topicId: 'unboxing_influencers',
      topicLabelHe: TOPIC_LABELS_HE.unboxing_influencers,
      title: 'מאחורי המיקרופון והתאורה: איזה ציוד צילום ועריכה בוחרים היום יוטיוברים מתחילים?',
      summary: 'פתיחת קופסה והשוואת מיקרופונים אלחוטיים, תאורת LED ומצלמות ולוג בתקציב נגיש.',
      link: 'https://www.ynet.co.il/digital',
      publishedAt: new Date(now - 102 * 60_000).toISOString(),
      categoryHe: 'ציוד יוצרים',
      isLive: false,
    },
    // Parashat HaShavua & Bar Mitzvah
    {
      id: 'curated-par-1',
      sourceId: 'google',
      sourceName: 'מדור מסורת וקהילה',
      topicId: 'parasha_barmitzvah',
      topicLabelHe: TOPIC_LABELS_HE.parasha_barmitzvah,
      title: 'פרשת השבוע במבט עכשווי: מסרים קצרים ומחברים לשולחן השבת המשפחתי',
      summary: 'שלוש נקודות השראה קצרות מהפרשה שמתאימות לשיחה משפחתית ולשילוב בדרשת בר המצווה.',
      link: 'https://www.hebcal.com/sedrot/',
      publishedAt: new Date(now - 30 * 60_000).toISOString(),
      categoryHe: 'פרשת השבוע',
      isLive: false,
    },
    {
      id: 'curated-par-2',
      sourceId: 'google',
      sourceName: 'מדור בר מצווה',
      topicId: 'parasha_barmitzvah',
      topicLabelHe: TOPIC_LABELS_HE.parasha_barmitzvah,
      title: 'מדריך להורים ולחתן בר המצווה: איך מתכוננים לקריאה בתורה בלי לחץ?',
      summary: 'חלוקת לימוד טעמי המקרא לשבועות, בחירת נוסח (ספרדי / אשכנזי / תימני) וטיפים לדיבור מול קהל.',
      link: 'https://www.hebcal.com/converter',
      publishedAt: new Date(now - 84 * 60_000).toISOString(),
      categoryHe: 'הכנה לבר מצווה',
      isLive: false,
    },
    {
      id: 'curated-par-3',
      sourceId: 'google',
      sourceName: 'מדור מסורת וקהילה',
      topicId: 'parasha_barmitzvah',
      topicLabelHe: TOPIC_LABELS_HE.parasha_barmitzvah,
      title: 'עלייה לתורה בכותל או בבית הכנסת השכונתי: צ׳קליסט טלית, תפילין ושבת חתן',
      summary: 'מתי מתחילים להניח תפילין לפני התאריך העברי, מה חשוב לבדוק אצל סופר סת״ם ואיך בונים לו״ז רגוע.',
      link: 'https://www.hebcal.com/shabbat',
      publishedAt: new Date(now - 140 * 60_000).toISOString(),
      categoryHe: 'בר מצווה',
      isLive: false,
    },
  ];
}

let rssCache: {
  fetchedAt: number;
  items: RssArticle[];
  liveSources: string[];
  topicCounts: Record<RssTopicId, number>;
  dedupedCount: number;
} | null = null;
const RSS_CACHE_TTL_MS = 5 * 60_000;

// Conditional GET (ETag / Last-Modified) cache per RSS feed URL to save bandwidth
const rssFeedHttpCache = new Map<
  string,
  { etag?: string; lastModified?: string; items: RssArticle[] }
>();

const ISRAEL_CITY_SIGNALS: ReadonlyArray<{ city: string; patterns: string[] }> = [
  { city: 'תל אביב-יפו', patterns: ['תל אביב', 'ת״א', 'ת"א', 'יפו', 'פלורנטין', 'רוטשילד', 'נמל תל אביב'] },
  { city: 'ירושלים', patterns: ['ירושלים', 'מחנה יהודה', 'כותל'] },
  { city: 'חיפה', patterns: ['חיפה', 'כרמל', 'טכניון'] },
  { city: 'באר שבע', patterns: ['באר שבע', 'ב״ש', 'הנגב'] },
  { city: 'אילת', patterns: ['אילת', 'ים סוף'] },
  { city: 'רמת גן', patterns: ['רמת גן', 'גבעתיים', 'הבורסה'] },
  { city: 'הרצליה', patterns: ['הרצליה', 'רעננה', 'כפר סבא'] },
  { city: 'ראשון לציון', patterns: ['ראשון לציון', 'ראשל״צ', 'חולון', 'בת ים'] },
  { city: 'אשדוד', patterns: ['אשדוד', 'אשקלון'] },
  { city: 'נתניה', patterns: ['נתניה', 'חדרה'] },
];

const HEBREW_DEDUPE_STOPWORDS = new Set([
  'של',
  'על',
  'את',
  'עם',
  'או',
  'גם',
  'אבל',
  'כי',
  'זה',
  'זו',
  'הוא',
  'היא',
  'הם',
  'אחרי',
  'לפני',
  'בגלל',
  'עוד',
  'כל',
  'מה',
  'איך',
  'למה',
  'היום',
  'השבוע',
  'בישראל',
  'חדש',
  'חדשה',
]);

function stripXml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractXmlTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? stripXml(match[1]) : '';
}

function detectIsraeliCityFromText(text: string): string {
  for (const entry of ISRAEL_CITY_SIGNALS) {
    if (entry.patterns.some((p) => text.includes(p))) {
      return entry.city;
    }
  }
  return 'תל אביב-יפו';
}

function classifyVerticalSubsite(
  title: string,
  summary: string,
  topicId: RssTopicId,
  defaultSubsite?: RssVerticalSubsite,
): RssVerticalSubsite {
  const hay = `${title} ${summary}`.toLowerCase();
  if (/גאווה|להט״ב|להט"ב|מצעד הגאווה|קווירי|טרנס/.test(hay)) return 'proud';
  if (/מועדון|מסיב|ליין|דיג׳יי|דיג'יי|חיי לילה|בר |קוקטייל|פסטיבל|הופע/.test(hay)) return 'nightlife';
  if (/תאילנד|טיסות|חופשה|נוודות|טיול|יעד|קופנגן|אירופה|מלון/.test(hay)) return 'partners';
  if (/דרושים|משרות|גיוס עובדים|שכר|קריירה|הייטק|משכורת|פיטורים/.test(hay)) return 'jobs';
  if (/רכב חשמלי|טעינה|טסלה|byd|ev\b|אופנוע|רכב/.test(hay)) return 'sector51';
  if (/שיר חדש|אלבום|סינגל|ספרות|תיאטרון|קולנוע|סדרה/.test(hay)) return 'stage';
  if (/טיקטוק|ויראלי|מימ|מצחיק|יוטיוב|משפיענ/.test(hay)) return 'meme';
  if (defaultSubsite) return defaultSubsite;
  if (topicId === 'invest_tech') return 'forum';
  if (topicId === 'economy') return 'jobs';
  if (topicId === 'music_celebs') return 'nightlife';
  if (topicId === 'unboxing_influencers') return 'meme';
  if (topicId === 'parasha_barmitzvah') return 'tips';
  return 'forum';
}

function tokenizeHebrewHeadline(title: string): Set<string> {
  // Strip trailing publisher suffix like " - כלכליסט" or " | גלובס"
  const cleaned = title
    .replace(/\s+[-–—|]\s+[^-–—|]{2,36}$/u, '')
    .toLowerCase()
    .replace(/[^\u0590-\u05FFa-z0-9\s]/gi, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/^[ובהלכמש](?=[\u0590-\u05FF]{3,})/, ''))
    .filter((t) => t.length >= 2 && !HEBREW_DEDUPE_STOPWORDS.has(t));
  return new Set(tokens);
}

function headlineSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let overlap = 0;
  for (const token of a) {
    if (b.has(token)) overlap += 1;
  }
  const denom = Math.min(a.size, b.size);
  return denom > 0 ? overlap / denom : 0;
}

function deduplicateAndClusterRssArticles(articles: RssArticle[]): {
  deduped: RssArticle[];
  removedCount: number;
} {
  const clusters: Array<{ article: RssArticle; tokens: Set<string>; sources: Set<string> }> = [];
  let removedCount = 0;

  for (const item of articles) {
    const tokens = tokenizeHebrewHeadline(item.title);
    let matchedCluster: (typeof clusters)[number] | null = null;
    for (const c of clusters) {
      if (headlineSimilarity(tokens, c.tokens) >= 0.55) {
        matchedCluster = c;
        break;
      }
    }
    if (matchedCluster) {
      removedCount += 1;
      matchedCluster.sources.add(item.sourceName);
      // Prefer direct publisher (non-google) link/summary when merging with Google News
      if (matchedCluster.article.sourceId === 'google' && item.sourceId !== 'google') {
        matchedCluster.article = {
          ...item,
          clusterSources: Array.from(matchedCluster.sources),
          sourceCount: matchedCluster.sources.size,
        };
      } else {
        matchedCluster.article.clusterSources = Array.from(matchedCluster.sources);
        matchedCluster.article.sourceCount = matchedCluster.sources.size;
      }
    } else {
      const sources = new Set<string>([item.sourceName]);
      clusters.push({
        article: {
          ...item,
          clusterSources: [item.sourceName],
          sourceCount: 1,
        },
        tokens,
        sources,
      });
    }
  }

  return {
    deduped: clusters.map((c) => c.article),
    removedCount,
  };
}

function parseFeedXml(xml: string, feed: RssFeedConfig): RssArticle[] {
  const items: RssArticle[] = [];
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (let i = 0; i < Math.min(blocks.length, 7); i++) {
    const block = blocks[i];
    const rawTitle = extractXmlTag(block, 'title');
    if (!rawTitle) continue;
    const rawSourceTag = extractXmlTag(block, 'source');
    const cleanTitle =
      feed.id === 'google' && rawSourceTag
        ? rawTitle.replace(new RegExp(`\\s*[-–—|]\\s*${rawSourceTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), '').trim() || rawTitle
        : rawTitle;
    const rawLink = extractXmlTag(block, 'link');
    const description = extractXmlTag(block, 'description');
    const pubDate = extractXmlTag(block, 'pubDate');
    const parsedDate = pubDate ? new Date(pubDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const effectiveSourceName =
      feed.id === 'google' && rawSourceTag ? `${rawSourceTag} · Google News` : feed.nameHe;
    const summaryText = (description || `כתבה מתוך ${effectiveSourceName}`).slice(0, 260);
    const detectedCity = detectIsraeliCityFromText(`${cleanTitle} ${summaryText}`);
    const targetSubsite = classifyVerticalSubsite(
      cleanTitle,
      summaryText,
      feed.topicId,
      feed.defaultSubsite,
    );

    items.push({
      id: `${feed.feedKey}-${i}-${cleanTitle.slice(0, 14)}`,
      sourceId: feed.id,
      sourceName: effectiveSourceName,
      topicId: feed.topicId,
      topicLabelHe: TOPIC_LABELS_HE[feed.topicId],
      title: cleanTitle.slice(0, 180),
      summary: summaryText,
      link: isSafeHttpUrl(rawLink) ? rawLink : feed.siteUrl,
      publishedAt,
      categoryHe: feed.categoryHe,
      isLive: true,
      detectedCity,
      targetSubsite,
    });
  }
  return items;
}

async function fetchRssFeeds(): Promise<{
  items: RssArticle[];
  liveSources: string[];
  topicCounts: Record<RssTopicId, number>;
  dedupedCount: number;
}> {
  if (rssCache && Date.now() - rssCache.fetchedAt < RSS_CACHE_TTL_MS) {
    return {
      items: rssCache.items,
      liveSources: rssCache.liveSources,
      topicCounts: rssCache.topicCounts,
      dedupedCount: rssCache.dedupedCount,
    };
  }

  const settled = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4800);
      try {
        const cachedHttp = rssFeedHttpCache.get(feed.url);
        const headers: Record<string, string> = {
          'User-Agent': 'chatfxp-reader/2.0 (+https://chatfxp.com)',
          Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        };
        if (cachedHttp?.etag) headers['If-None-Match'] = cachedHttp.etag;
        if (cachedHttp?.lastModified) headers['If-Modified-Since'] = cachedHttp.lastModified;

        const res = await fetch(feed.url, {
          signal: controller.signal,
          headers,
        });
        if (res.status === 304 && cachedHttp) {
          return { sourceId: feed.id, topicId: feed.topicId, items: cachedHttp.items };
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const parsed = parseFeedXml(text, feed);
        if (parsed.length > 0) {
          rssFeedHttpCache.set(feed.url, {
            etag: res.headers.get('etag') || undefined,
            lastModified: res.headers.get('last-modified') || undefined,
            items: parsed,
          });
        }
        return { sourceId: feed.id, topicId: feed.topicId, items: parsed };
      } finally {
        clearTimeout(timer);
      }
    }),
  );

  const rawCollected: RssArticle[] = [];
  const liveSourceSet = new Set<string>();

  for (const entry of settled) {
    if (entry.status === 'fulfilled' && entry.value.items.length > 0) {
      liveSourceSet.add(entry.value.sourceId);
      rawCollected.push(...entry.value.items);
    }
  }

  // Deduplicate & cluster near-identical Hebrew headlines across publishers & Google News
  const { deduped, removedCount } = deduplicateAndClusterRssArticles(rawCollected);
  const collected: RssArticle[] = [...deduped];

  // Ensure every single one of the 6 topics has rich coverage (top up only if < 3 live articles)
  const curatedPool = getCuratedTopicArticles();
  const allTopics: RssTopicId[] = [
    'tabloids',
    'music_celebs',
    'economy',
    'invest_tech',
    'unboxing_influencers',
    'parasha_barmitzvah',
  ];

  for (const topicId of allTopics) {
    const existingCount = collected.filter((a) => a.topicId === topicId).length;
    if (existingCount < 3) {
      const topUps = curatedPool
        .filter((a) => a.topicId === topicId)
        .slice(0, 3 - existingCount)
        .map((a) => ({
          ...a,
          detectedCity: detectIsraeliCityFromText(`${a.title} ${a.summary}`),
          targetSubsite: classifyVerticalSubsite(a.title, a.summary, a.topicId),
          clusterSources: [a.sourceName],
          sourceCount: 1,
        }));
      collected.push(...topUps);
    }
  }

  collected.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  // Cap per topic so no single noisy feed crowds out other topics
  const perTopicCapped: RssArticle[] = [];
  const topicCounts: Record<RssTopicId, number> = {
    tabloids: 0,
    music_celebs: 0,
    economy: 0,
    invest_tech: 0,
    unboxing_influencers: 0,
    parasha_barmitzvah: 0,
  };

  for (const item of collected) {
    if (topicCounts[item.topicId] < 14) {
      perTopicCapped.push(item);
      topicCounts[item.topicId] += 1;
    }
  }

  rssCache = {
    fetchedAt: Date.now(),
    items: perTopicCapped,
    liveSources: Array.from(liveSourceSet),
    topicCounts,
    dedupedCount: removedCount,
  };

  return {
    items: rssCache.items,
    liveSources: rssCache.liveSources,
    topicCounts: rssCache.topicCounts,
    dedupedCount: rssCache.dedupedCount,
  };
}

// ================= PARASHAT HASHAVUA & BAR MITZVAH HELPER =================

interface ParashaDetailMeta {
  bookHe: string;
  torahReadingHe: string;
  haftarahHe: string;
  summaryHe: string;
  keyMessageHe: string;
  barMitzvahTipHe: string;
}

const PARASHA_DICTIONARY: Record<string, ParashaDetailMeta> = {
  'בראשית': {
    bookHe: 'ספר בראשית',
    torahReadingHe: 'בראשית א׳–ו׳',
    haftarahHe: 'ישעיהו מ״ב, ה׳–מ״ג, י׳',
    summaryHe: 'בריאת העולם בשישה ימים, השבת הראשונה, סיפור גן עדן והאחריות האנושית הראשונה על העולם.',
    keyMessageHe: 'כל התחלה חדשה מתחילה בדיבור חיובי, יצירה ובחירה בטוב.',
    barMitzvahTipHe: 'דרשה נהדרת על "התחלות חדשות" — איך גם גיל 13 הוא בריאה מחודשת של אחריות ועצמאות.',
  },
  'וישב': {
    bookHe: 'ספר בראשית',
    torahReadingHe: 'בראשית ל״ז–מ׳',
    haftarahHe: 'עמוס ב׳, ו׳–ג׳, ח׳',
    summaryHe: 'חלומות יוסף, כתונת הפסים, מכירת יוסף למצרים ופתרון חלומות שר המשקים ושר האופים.',
    keyMessageHe: 'גם ברגעים הכי קשים ומפתיעים, שמירה על הערכים והאמונה סוללת את הדרך להצלחה.',
    barMitzvahTipHe: 'מתאים מאוד לדבר על חלומות גדולים בגיל 13 ועל חשיבות האחדות במשפחה ובין אחים.',
  },
  'מקץ': {
    bookHe: 'ספר בראשית',
    torahReadingHe: 'בראשית מ״א–מ״ד',
    haftarahHe: 'מלכים א׳ ג׳, ט״ו–ד׳, א׳ (או זכריה ב׳ בחנוכה)',
    summaryHe: 'חלומות פרעה על שבע הפרות והשיבולים, עליית יוסף למשנה למלך מצרים והמפגש המחודש עם אחיו.',
    keyMessageHe: 'ביום אחד הכול יכול להשתנות לטובה — מנהיגות אמיתית נמדדת ביכולת לתכנן קדימה ולדאוג לאחרים.',
    barMitzvahTipHe: 'אם הפרשה חלה בחנוכה, אפשר לחבר בדרשה בין האור של חנוכה לחוכמה והיוזמה של יוסף.',
  },
  'ויגש': {
    bookHe: 'ספר בראשית',
    torahReadingHe: 'בראשית מ״ד–מ״ז',
    haftarahHe: 'יחזקאל ל״ז, ט״ו–כ״ח',
    summaryHe: 'יהודה ניגש להגן על בנימין, יוסף מתוודע אל אחיו ("אני יוסף") ויעקב ומשפחתו יורדים למצרים.',
    keyMessageHe: 'ערבות הדדית, סליחה ואומץ לקחת אחריות הם הכוח שמאחד משפחה ועם שלם.',
    barMitzvahTipHe: 'יהודה מלמד מהי לקיחת אחריות של אדם בוגר — נושא מושלם לדרשת כניסה למצוות.',
  },
  'ויחי': {
    bookHe: 'ספר בראשית',
    torahReadingHe: 'בראשית מ״ז–נ׳',
    haftarahHe: 'מלכים א׳ ב׳, א׳–י״ב',
    summaryHe: 'יעקב מברך את אפרים ומנשה ואת שנים עשר השבטים, ומסיים את ספר בראשית בברכת "חזק חזק ונתחזק".',
    keyMessageHe: 'לכל אחד מאיתנו יש כישרון ייחודי — הברכה של יעקב מכירה בכוח המיוחד של כל שבט.',
    barMitzvahTipHe: 'בסוף הקריאה כל הקהל קורא "חזק חזק ונתחזק" — רגע מרגש במיוחד לחתן בר המצווה!',
  },
  'שמות': {
    bookHe: 'ספר שמות',
    torahReadingHe: 'שמות א׳–ו׳',
    haftarahHe: 'ישעיהו כ״ז, ו׳–כ״ח, י״ג',
    summaryHe: 'שעבוד מצרים, לידת משה והצלתו בתיבה, הסנה הבוער והשליחות הראשונה מול פרעה.',
    keyMessageHe: 'מנהיגות מתחילה ברגע שמביטים הצידה ורואים את הכאב של הזולת — כמו משה שיצא אל אחיו.',
    barMitzvahTipHe: 'אפשר להתמקד במשמעות השם של חתן בר המצווה ואיך השם מלווה את הזהות שלנו.',
  },
};

function resolveParashaMeta(parashaNameHe: string): ParashaDetailMeta {
  const cleaned = parashaNameHe.replace(/^פרשת\s+/, '').trim();
  for (const [key, meta] of Object.entries(PARASHA_DICTIONARY)) {
    if (cleaned.includes(key)) return meta;
  }
  return {
    bookHe: 'חמישה חומשי תורה',
    torahReadingHe: `קריאת ${parashaNameHe.startsWith('פרשת') ? parashaNameHe : `פרשת ${parashaNameHe}`}`,
    haftarahHe: 'הפטרת השבוע לפי נוסח הקהילה',
    summaryHe:
      'פרשת השבוע מלווה את מעגל השנה היהודי בערכים של אחריות אישית, ערבות הדדית, חסד ודרך ארץ בחיי היומיום.',
    keyMessageHe: 'כל צעד קטן של אחריות וכבוד לזולת הופך את השבוע שלנו למשמעותי יותר.',
    barMitzvahTipHe:
      'התחילו בקריאת הפרשה 3–4 חודשים לפני השבת, בחרו רעיון מרכזי אחד מהפרשה וחברו אותו לחוויה אישית בדרשה.',
  };
}

let parashaCache: {
  fetchedAt: number;
  data: {
    parashaHe: string;
    bookHe: string;
    shabbatDateIso: string;
    shabbatDateHe: string;
    hebrewDateHe: string;
    haftarahHe: string;
    torahReadingHe: string;
    summaryHe: string;
    keyMessageHe: string;
    barMitzvahTipHe: string;
    candleLightingTlv: string;
    candleLightingJlm: string;
    havdalahTlv: string;
    live: boolean;
  };
} | null = null;

async function getWeeklyParashaInfo() {
  if (parashaCache && Date.now() - parashaCache.fetchedAt < 3 * 3600_000) {
    return parashaCache.data;
  }

  let parashaHe = 'פרשת מקץ';
  let shabbatDateIso = new Date().toISOString().split('T')[0];
  let candleLightingTlv = '16:17';
  let candleLightingJlm = '15:59';
  let havdalahTlv = '17:17';
  let live = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    try {
      const [tlvRes, jlmRes] = await Promise.all([
        fetch('https://www.hebcal.com/shabbat?cfg=json&geonameid=293397&M=on&lg=he', {
          signal: controller.signal,
        }),
        fetch('https://www.hebcal.com/shabbat?cfg=json&geonameid=281184&M=on&lg=he', {
          signal: controller.signal,
        }),
      ]);

      if (tlvRes.ok) {
        const data = (await tlvRes.json()) as {
          items?: { category?: string; title?: string; hebrew?: string; date?: string }[];
        };
        const items = data.items || [];
        const parashaItem = items.find((i) => i.category === 'parashat');
        const candlesItem = items.find((i) => i.category === 'candles');
        const havdalahItem = items.find((i) => i.category === 'havdalah');

        if (parashaItem) {
          parashaHe = parashaItem.hebrew || parashaItem.title || parashaHe;
          if (parashaItem.date) shabbatDateIso = parashaItem.date.split('T')[0];
          live = true;
        }
        if (candlesItem?.date) {
          const dt = new Date(candlesItem.date);
          if (!Number.isNaN(dt.getTime())) {
            candleLightingTlv = new Intl.DateTimeFormat('he-IL', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jerusalem',
            }).format(dt);
          }
        }
        if (havdalahItem?.date) {
          const dt = new Date(havdalahItem.date);
          if (!Number.isNaN(dt.getTime())) {
            havdalahTlv = new Intl.DateTimeFormat('he-IL', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jerusalem',
            }).format(dt);
          }
        }
      }

      if (jlmRes.ok) {
        const jData = (await jlmRes.json()) as {
          items?: { category?: string; date?: string }[];
        };
        const jCandles = (jData.items || []).find((i) => i.category === 'candles');
        if (jCandles?.date) {
          const dt = new Date(jCandles.date);
          if (!Number.isNaN(dt.getTime())) {
            candleLightingJlm = new Intl.DateTimeFormat('he-IL', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jerusalem',
            }).format(dt);
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback to seasonal defaults below
  }

  // Compute upcoming Saturday if live date wasn't fetched
  if (!live) {
    const now = new Date();
    const daysToSat = (6 - now.getDay() + 7) % 7;
    const sat = new Date(now.getTime() + daysToSat * 86_400_000);
    shabbatDateIso = sat.toISOString().split('T')[0];
  }

  const shabbatDateObj = new Date(`${shabbatDateIso}T12:00:00Z`);
  const shabbatDateHe = new Intl.DateTimeFormat('he-IL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jerusalem',
  }).format(shabbatDateObj);

  const hebrewDateHe = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jerusalem',
  }).format(shabbatDateObj);

  const meta = resolveParashaMeta(parashaHe);
  const result = {
    parashaHe,
    bookHe: meta.bookHe,
    shabbatDateIso,
    shabbatDateHe,
    hebrewDateHe,
    haftarahHe: meta.haftarahHe,
    torahReadingHe: meta.torahReadingHe,
    summaryHe: meta.summaryHe,
    keyMessageHe: meta.keyMessageHe,
    barMitzvahTipHe: meta.barMitzvahTipHe,
    candleLightingTlv,
    candleLightingJlm,
    havdalahTlv,
    live,
  };

  parashaCache = { fetchedAt: Date.now(), data: result };
  return result;
}

async function calculateBarMitzvahFromDob(dobIso: string, afterSunset: boolean) {
  const [yStr, mStr, dStr] = dobIso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  const baseDob = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const adjustedDob = afterSunset ? new Date(baseDob.getTime() + 86_400_000) : baseDob;

  let hebrewBirthDateHe = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(adjustedDob);

  let barMitzvahDateObj = new Date(Date.UTC(year + 13, month - 1, day, 12, 0, 0));
  let barMitzvahHebrewDateHe = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(barMitzvahDateObj);
  let parashaHe = 'תואם לשבת הסמוכה לתאריך העברי';
  let live = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const convUrl = `https://www.hebcal.com/converter?cfg=json&date=${dobIso}&g2h=1&strict=1${afterSunset ? '&gs=on' : ''}`;
      const convRes = await fetch(convUrl, { signal: controller.signal });
      if (convRes.ok) {
        const conv = (await convRes.json()) as {
          hy?: number;
          hm?: string;
          hd?: number;
          hebrew?: string;
        };
        if (conv.hy && conv.hm && conv.hd) {
          hebrewBirthDateHe = conv.hebrew || hebrewBirthDateHe;
          const bmHy = conv.hy + 13;
          // Convert 13th Hebrew birthday back to Gregorian
          const h2gUrl = `https://www.hebcal.com/converter?cfg=json&hy=${bmHy}&hm=${encodeURIComponent(conv.hm)}&hd=${conv.hd}&h2g=1&strict=1`;
          const h2gRes = await fetch(h2gUrl, { signal: controller.signal });
          if (h2gRes.ok) {
            const h2g = (await h2gRes.json()) as {
              gy?: number;
              gm?: number;
              gd?: number;
              hebrew?: string;
            };
            if (h2g.gy && h2g.gm && h2g.gd) {
              barMitzvahDateObj = new Date(Date.UTC(h2g.gy, h2g.gm - 1, h2g.gd, 12, 0, 0));
              barMitzvahHebrewDateHe = h2g.hebrew || barMitzvahHebrewDateHe;
              live = true;
            }
          }
        }
      }

      // Look up the Shabbat Parasha on or immediately following the 13th birthday
      const daysUntilSat = (6 - barMitzvahDateObj.getUTCDay() + 7) % 7;
      const shabbatObj = new Date(barMitzvahDateObj.getTime() + daysUntilSat * 86_400_000);
      const startIso = shabbatObj.toISOString().split('T')[0];
      const endIso = new Date(shabbatObj.getTime() + 7 * 86_400_000).toISOString().split('T')[0];
      const sedraRes = await fetch(
        `https://www.hebcal.com/hebcal?v=1&cfg=json&s=on&i=on&lg=he&start=${startIso}&end=${endIso}`,
        { signal: controller.signal },
      );
      if (sedraRes.ok) {
        const sedra = (await sedraRes.json()) as {
          items?: { category?: string; hebrew?: string; title?: string }[];
        };
        const found = (sedra.items || []).find((i) => i.category === 'parashat');
        if (found) {
          parashaHe = found.hebrew || found.title || parashaHe;
          live = true;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback using built-in Intl Hebrew calendar
  }

  const daysUntilSat = (6 - barMitzvahDateObj.getUTCDay() + 7) % 7;
  const shabbatObj = new Date(barMitzvahDateObj.getTime() + daysUntilSat * 86_400_000);
  const tefillinObj = new Date(barMitzvahDateObj.getTime() - 30 * 86_400_000);

  const fmtDate = (dt: Date) =>
    new Intl.DateTimeFormat('he-IL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(dt);

  const meta = resolveParashaMeta(parashaHe);

  return {
    gregorianDob: dobIso,
    afterSunset,
    hebrewBirthDateHe,
    barMitzvahHebrewDateHe,
    barMitzvahGregorianDateHe: fmtDate(barMitzvahDateObj),
    shabbatDateHe: `שבת, ${fmtDate(shabbatObj)}`,
    parashaHe,
    haftarahHintHe: meta.haftarahHe,
    tefillinStartHintHe: `הנחת תפילין (חודש לפני): החל מ-${fmtDate(tefillinObj)}`,
    live,
  };
}

function isBlockedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.')
    );
  }
  return false;
}

function parseDeviceHeaders(ua: string) {
  let os = 'מערכת הפעלה לא מזוהה';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'דפדפן מודרני';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

  const deviceType = /Mobile|Android|iPhone/i.test(ua)
    ? 'מובייל'
    : /iPad|Tablet/i.test(ua)
      ? 'טאבלט'
      : 'דסקטופ';

  return { os, browser, deviceType };
}

function getCloudflareWorkerTemplate(): string {
  return [
    '// Cloudflare Worker — *.chatfxp.com subdomain router + Cloudflare Workers AI (/ai & /gifs)',
    '// Bindings required in wrangler.toml: [ai] binding = "AI"',
    '// Optional secrets: WORKER_SECRET, PORTAL_ORIGIN, KLIPY_API_KEY',
    'const SUBSITES = {',
    "  'forum.chatfxp.com': 'forum',",
    "  'marketplace.chatfxp.com': 'marketplace',",
    "  'dating.chatfxp.com': 'dating',",
    "  'shlish.chatfxp.com': 'shlish',",
    "  'babylee.chatfxp.com': 'babylee',",
    "  'tips.chatfxp.com': 'tips',",
    "  'ask.chatfxp.com': 'ask',",
    "  'news.chatfxp.com': 'news',",
    "  'meme.chatfxp.com': 'meme',",
    "  'jobs.chatfxp.com': 'jobs',",
    "  'partners.chatfxp.com': 'partners',",
    "  'nightlife.chatfxp.com': 'nightlife',",
    "  'proud.chatfxp.com': 'proud',",
    "  'girls.chatfxp.com': 'girls',",
    "  'stage.chatfxp.com': 'stage',",
    "  'schoolsux.chatfxp.com': 'schoolsux',",
    "  'hevre.chatfxp.com': 'hevre',",
    "  'mekusharim.chatfxp.com': 'mekusharim',",
    "  'sector51.chatfxp.com': 'sector51',",
    "  'chatfxp.com': 'forum',",
    "  'www.chatfxp.com': 'forum',",
    '};',
    '',
    'function verifyWorkerAuth(request, env) {',
    '  if (!env.WORKER_SECRET) return true;',
    "  const auth = request.headers.get('Authorization') || '';",
    '  return auth === `Bearer ${env.WORKER_SECRET}`;',
    '}',
    '',
    'export default {',
    '  async fetch(request, env) {',
    '    const url = new URL(request.url);',
    '',
    '    // 1. Health check',
    "    if (url.pathname === '/health') {",
    '      return Response.json({',
    '        ok: true,',
    '        hasAiBinding: Boolean(env.AI),',
    "        model: env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct',",
    '      });',
    '    }',
    '',
    '    // 2. Cloudflare Workers AI endpoint (POST /ai)',
    "    if (url.pathname === '/ai' && request.method === 'POST') {",
    '      if (!verifyWorkerAuth(request, env)) {',
    "        return Response.json({ error: 'Unauthorized' }, { status: 401 });",
    '      }',
    '      if (!env.AI) {',
    "        return Response.json({ error: 'Missing [ai] binding in wrangler.toml' }, { status: 500 });",
    '      }',
    '      const body = await request.json().catch(() => ({}));',
    "      const mode = typeof body.mode === 'string' ? body.mode : 'gif-caption';",
    "      const prompt = typeof body.prompt === 'string' ? body.prompt.slice(0, 240) : '';",
    "      const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';",
    '',
    "      if (mode === 'ping') {",
    '        const pingOut = await env.AI.run(model, {',
    '          messages: [',
    "            { role: 'system', content: 'Reply in Hebrew in 6 words max.' },",
    "            { role: 'user', content: 'אשר שהחיבור ל-Cloudflare Workers AI פעיל.' },",
    '          ],',
    '          max_tokens: 40,',
    '        });',
    '        return Response.json({ ok: true, model, reply: pingOut?.response || "מחובר ל-Workers AI!" });',
    '      }',
    '',
    '      const systemPrompt =',
    "        'אתה יוצר תגובות GIF שנונות וקצרות בעברית לקהילת נוער, תיכון וצבא בישראל (chatfxp.com). ' +",
    "        'החזר JSON בלבד בפורמט: {\"title\":\"עד 4 מילים\",\"caption\":\"עד 6 מילים\",\"emoji\":\"אימוג׳י אחד\",\"theme\":\"fire|neon|army|pride|pink|ocean|gold|cyber\"}';",
    '      const aiResult = await env.AI.run(model, {',
    '        messages: [',
    "          { role: 'system', content: systemPrompt },",
    "          { role: 'user', content: prompt || 'תגובה מצחיקה אקראית לצ׳אט' },",
    '        ],',
    '        max_tokens: 120,',
    '      });',
    '      return Response.json({',
    '        ok: true,',
    '        model,',
    '        reply: aiResult?.response || "",',
    '      });',
    '    }',
    '',
    '    // 3. Optional Edge GIF endpoint (GET /gifs?q=...)',
    "    if (url.pathname === '/gifs') {",
    '      if (!verifyWorkerAuth(request, env)) {',
    "        return Response.json({ error: 'Unauthorized' }, { status: 401 });",
    '      }',
    "      const q = (url.searchParams.get('q') || '').slice(0, 80);",
    '      if (env.KLIPY_API_KEY) {',
    '        const ep = q',
    '          ? `https://api.klipy.com/api/v1/${encodeURIComponent(env.KLIPY_API_KEY)}/gifs/search?q=${encodeURIComponent(q)}&per_page=12`',
    '          : `https://api.klipy.com/api/v1/${encodeURIComponent(env.KLIPY_API_KEY)}/gifs/trending?per_page=12`;',
    '        const r = await fetch(ep);',
    '        if (r.ok) return new Response(r.body, { headers: { "Content-Type": "application/json" } });',
    '      }',
    '      return Response.json({ provider: "cloudflare-worker", items: [] });',
    '    }',
    '',
    '    // 4. Default *.chatfxp.com subdomain & SEO edge router',
    '    if (!env.PORTAL_ORIGIN) {',
    "      return Response.json({ ok: true, service: 'chatfxp-cloudflare-ai-worker', endpoints: ['/health', '/ai', '/gifs'] });",
    '    }',
    "    const subsite = SUBSITES[url.hostname.toLowerCase()] || 'forum';",
    '    const origin = new URL(url.pathname + url.search, env.PORTAL_ORIGIN);',
    "    const isSeoAsset = url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml' || url.pathname === '/rss.xml' || url.pathname === '/llms.txt' || url.pathname === '/llms-full.txt' || url.pathname === '/ai.txt';",
    "    if (!isSeoAsset && url.pathname === '/' && !origin.searchParams.has('subsite')) {",
    "      origin.searchParams.set('subsite', subsite);",
    '    }',
    '    const headers = new Headers(request.headers);',
    "    headers.set('X-ChatFXP-Subsite', subsite);",
    "    headers.set('X-Forwarded-Host', url.hostname);",
    '    return fetch(origin.toString(), {',
    '      method: request.method,',
    '      headers,',
    "      cf: { cacheTtl: isSeoAsset ? 3600 : 0 },",
    '    });',
    '  },',
    '};',
  ].join('\n');
}

function getCloudflareWranglerTemplate(): string {
  return [
    'name = "chatfxp-ai-worker"',
    'main = "src/index.js"',
    'compatibility_date = "2026-03-01"',
    '',
    '[ai]',
    'binding = "AI"',
    '',
    '[vars]',
    'AI_MODEL = "@cf/meta/llama-3.1-8b-instruct"',
    '# Optional: set PORTAL_ORIGIN, WORKER_SECRET via `wrangler secret put`',
  ].join('\n');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveCanonicalOrigin(req: express.Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl.replace(/\/+$/, '');
  }
  const forwardedHost = req.header('x-forwarded-host') || req.header('host') || 'chatfxp.com';
  const cleanHost = forwardedHost.split(',')[0].trim();
  const proto = req.header('x-forwarded-proto') || req.protocol || 'https';
  return `${proto}://${cleanHost}`.replace(/\/+$/, '');
}

// ================= ISRAEL LIVE PULSE (Weather, Forex, Holiday, Flights, Maritime) =================

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function weatherCodeToHe(code: number): string {
  if (code === 0) return 'בהיר';
  if (code === 1 || code === 2) return 'מעונן חלקית';
  if (code === 3) return 'מעונן';
  if (code === 45 || code === 48) return 'ערפל קל';
  if (code >= 51 && code <= 57) return 'טפטוף';
  if (code >= 61 && code <= 67) return 'גשם';
  if (code >= 71 && code <= 77) return 'שלג / ברד';
  if (code >= 80 && code <= 82) return 'ממטרים';
  if (code >= 95) return 'סופת רעמים';
  return 'נעים';
}

function formatHebrewDateNow(): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    }).format(new Date());
  } catch {
    return 'לוח עברי';
  }
}

function formatGregorianDateNow(): { dayOfWeekHe: string; gregorianDateHe: string } {
  const now = new Date();
  try {
    const dayOfWeekHe = new Intl.DateTimeFormat('he-IL', {
      weekday: 'long',
      timeZone: 'Asia/Jerusalem',
    }).format(now);
    const gregorianDateHe = new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    }).format(now);
    return { dayOfWeekHe, gregorianDateHe };
  } catch {
    return {
      dayOfWeekHe: 'היום',
      gregorianDateHe: now.toISOString().split('T')[0],
    };
  }
}

interface HolidayItem {
  titleHe: string;
  dateIso: string;
  hebrewDate: string;
  daysUntil: number;
}

const FALLBACK_HOLIDAYS: readonly { titleHe: string; dateIso: string; hebrewDate: string }[] = [
  { titleHe: 'חנוכה (נר ראשון)', dateIso: '2026-12-04', hebrewDate: 'כ"ה בכסלו תשפ"ז' },
  { titleHe: 'זאת חנוכה', dateIso: '2026-12-12', hebrewDate: 'ב׳ בטבת תשפ"ז' },
  { titleHe: 'ט"ו בשבט', dateIso: '2027-01-23', hebrewDate: 'ט"ו בשבט תשפ"ז' },
  { titleHe: 'פורים', dateIso: '2027-03-23', hebrewDate: 'י"ד באדר ב׳ תשפ"ז' },
  { titleHe: 'פסח (ליל הסדר)', dateIso: '2027-04-21', hebrewDate: 'י"ד בניסן תשפ"ז' },
  { titleHe: 'יום העצמאות', dateIso: '2027-05-12', hebrewDate: 'ה׳ באייר תשפ"ז' },
  { titleHe: 'שבועות', dateIso: '2027-06-11', hebrewDate: 'ו׳ בסיוון תשפ"ז' },
  { titleHe: 'ראש השנה תשפ"ח', dateIso: '2027-10-02', hebrewDate: 'א׳ בתשרי תשפ"ח' },
  { titleHe: 'יום כיפור', dateIso: '2027-10-11', hebrewDate: 'י׳ בתשרי תשפ"ח' },
  { titleHe: 'סוכות', dateIso: '2027-10-16', hebrewDate: 'ט"ו בתשרי תשפ"ח' },
];

let holidayCache: { fetchedAt: number; holiday: HolidayItem } | null = null;
async function getNextJewishHoliday(): Promise<HolidayItem> {
  if (holidayCache && Date.now() - holidayCache.fetchedAt < 6 * 3600_000) {
    return holidayCache.holiday;
  }

  const now = new Date();
  const startIso = now.toISOString().split('T')[0];
  const future = new Date(now.getTime() + 140 * 86_400_000);
  const endIso = future.toISOString().split('T')[0];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(
        `https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&i=on&lg=he&start=${startIso}&end=${endIso}`,
        { signal: controller.signal },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          items?: { title?: string; date?: string; hebrew?: string; category?: string }[];
        };
        const upcoming = (data.items || []).find((item) => {
          if (item.category !== 'holiday' || !item.date) return false;
          const dt = new Date(item.date).getTime();
          return dt >= now.getTime() - 43_200_000;
        });
        if (upcoming && upcoming.date) {
          const daysUntil = Math.max(
            0,
            Math.ceil((new Date(upcoming.date).getTime() - now.getTime()) / 86_400_000),
          );
          const result: HolidayItem = {
            titleHe: upcoming.title || 'חג קרוב',
            dateIso: upcoming.date.split('T')[0],
            hebrewDate: upcoming.hebrew || '',
            daysUntil,
          };
          holidayCache = { fetchedAt: Date.now(), holiday: result };
          return result;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fallback below
  }

  const fallbackMatch =
    FALLBACK_HOLIDAYS.find((h) => new Date(h.dateIso).getTime() >= now.getTime() - 43_200_000) ||
    FALLBACK_HOLIDAYS[FALLBACK_HOLIDAYS.length - 1];
  const daysUntil = Math.max(
    0,
    Math.ceil((new Date(fallbackMatch.dateIso).getTime() - now.getTime()) / 86_400_000),
  );
  const fallbackResult: HolidayItem = { ...fallbackMatch, daysUntil };
  holidayCache = { fetchedAt: Date.now(), holiday: fallbackResult };
  return fallbackResult;
}

let forexCache: { fetchedAt: number; usdIls: number; eurIls: number; gbpIls: number; live: boolean } | null =
  null;
async function getLiveForex() {
  if (forexCache && Date.now() - forexCache.fetchedAt < 30 * 60_000) {
    return forexCache;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as { rates?: Record<string, number> };
        const ils = data.rates?.ILS;
        const eur = data.rates?.EUR;
        const gbp = data.rates?.GBP;
        if (ils && eur && gbp) {
          forexCache = {
            fetchedAt: Date.now(),
            usdIls: Number(ils.toFixed(3)),
            eurIls: Number((ils / eur).toFixed(3)),
            gbpIls: Number((ils / gbp).toFixed(3)),
            live: true,
          };
          return forexCache;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fallback below
  }
  return {
    fetchedAt: Date.now(),
    usdIls: 3.64,
    eurIls: 3.86,
    gbpIls: 4.61,
    live: false,
  };
}

const weatherCache = new Map<
  string,
  {
    fetchedAt: number;
    data: {
      tempC: number;
      feelsLikeC: number;
      humidityPct: number;
      windKmh: number;
      conditionHe: string;
      highC: number;
      lowC: number;
      forecast: { dayHe: string; highC: number; lowC: number; conditionHe: string }[];
      live: boolean;
    };
  }
>();

async function getLiveWeather(lat: number, lng: number) {
  const key = `${lat.toFixed(1)},${lng.toFixed(1)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < 10 * 60_000) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia%2FJerusalem&forecast_days=4`;
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = (await res.json()) as {
          current?: {
            temperature_2m?: number;
            apparent_temperature?: number;
            weather_code?: number;
            wind_speed_10m?: number;
            relative_humidity_2m?: number;
          };
          daily?: {
            time?: string[];
            temperature_2m_max?: number[];
            temperature_2m_min?: number[];
            weather_code?: number[];
          };
        };
        const cur = json.current;
        const daily = json.daily;
        if (cur && typeof cur.temperature_2m === 'number') {
          const dayNames = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
          const forecast = (daily?.time || []).slice(0, 4).map((iso, i) => {
            const d = new Date(iso);
            const label = i === 0 ? 'היום' : i === 1 ? 'מחר' : `יום ${dayNames[d.getDay()]}`;
            return {
              dayHe: label,
              highC: Math.round(daily?.temperature_2m_max?.[i] ?? cur.temperature_2m! + 3),
              lowC: Math.round(daily?.temperature_2m_min?.[i] ?? cur.temperature_2m! - 5),
              conditionHe: weatherCodeToHe(daily?.weather_code?.[i] ?? 0),
            };
          });
          const result = {
            tempC: Math.round(cur.temperature_2m),
            feelsLikeC: Math.round(cur.apparent_temperature ?? cur.temperature_2m),
            humidityPct: Math.round(cur.relative_humidity_2m ?? 58),
            windKmh: Math.round(cur.wind_speed_10m ?? 12),
            conditionHe: weatherCodeToHe(cur.weather_code ?? 0),
            highC: forecast[0]?.highC ?? Math.round(cur.temperature_2m + 3),
            lowC: forecast[0]?.lowC ?? Math.round(cur.temperature_2m - 5),
            forecast,
            live: true,
          };
          weatherCache.set(key, { fetchedAt: Date.now(), data: result });
          return result;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fallback below
  }

  return {
    tempC: 21,
    feelsLikeC: 21,
    humidityPct: 60,
    windKmh: 14,
    conditionHe: 'מעונן חלקית',
    highC: 23,
    lowC: 15,
    forecast: [
      { dayHe: 'היום', highC: 23, lowC: 15, conditionHe: 'מעונן חלקית' },
      { dayHe: 'מחר', highC: 24, lowC: 16, conditionHe: 'בהיר' },
      { dayHe: 'בעוד יומיים', highC: 22, lowC: 14, conditionHe: 'נעים' },
    ],
    live: false,
  };
}

interface FlightEntry {
  icao24: string;
  callsign: string;
  originCountry: string;
  routeHint: string;
  altitudeM: number;
  speedKmh: number;
  altitudeFt: number;
  speedKnots: number;
  heading: number;
  distanceKm: number;
  lat: number;
  lng: number;
  fr24Url: string;
  source: 'opensky' | 'corridor';
}

interface BenGurionFlightEntry {
  id: string;
  flightCode: string;
  airline: string;
  direction: 'arrival' | 'departure';
  cityHe: string;
  cityCode: string;
  countryHe: string;
  scheduledIso: string;
  estimatedIso: string;
  scheduledTimeHe: string;
  estimatedTimeHe: string;
  terminal: string;
  statusHe: string;
  statusEn: string;
  isDelayed: boolean;
  fr24Url: string;
}

interface TrendingMarketAssetEntry {
  symbol: string;
  name: string;
  priceUsd: number;
  changePct: number;
  kind: 'etf' | 'stock' | 'crypto';
  tagHe?: string;
  url: string;
}

interface TrendingMarketsPayload {
  etfs: TrendingMarketAssetEntry[];
  stocks: TrendingMarketAssetEntry[];
  crypto: TrendingMarketAssetEntry[];
  live: boolean;
  updatedAt: string;
}

let flightCache: { fetchedAt: number; states: unknown[][]; live: boolean } | null = null;
let tlvBoardCache: {
  fetchedAt: number;
  arrivals: BenGurionFlightEntry[];
  departures: BenGurionFlightEntry[];
  live: boolean;
  updatedAt: string;
} | null = null;
let trendingMarketsCache: { fetchedAt: number; payload: TrendingMarketsPayload } | null = null;

function parseIsraelWallClockMs(isoStr: string): number {
  const m = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0));
}

function getNowIsraelWallClockMs(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
    return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  } catch {
    return Date.now() + 2 * 3600_000;
  }
}

function extractHHMM(isoStr: string): string {
  const m = isoStr.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : '—';
}

async function getBenGurionBoard(): Promise<{
  arrivals: BenGurionFlightEntry[];
  departures: BenGurionFlightEntry[];
  live: boolean;
  updatedAt: string;
}> {
  if (tlvBoardCache && Date.now() - tlvBoardCache.fetchedAt < 180_000) {
    return {
      arrivals: tlvBoardCache.arrivals,
      departures: tlvBoardCache.departures,
      live: tlvBoardCache.live,
      updatedAt: tlvBoardCache.updatedAt,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(
        'https://data.gov.il/api/3/action/datastore_search?resource_id=e83f763b-b7d7-479e-b172-ae981ddc6de5&limit=350',
        {
          signal: controller.signal,
          headers: { 'User-Agent': 'chatfxp-aviation/1.0' },
        },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          result?: {
            records?: Array<{
              _id?: number;
              CHOPER?: string;
              CHFLTN?: string;
              CHOPERD?: string;
              CHSTOL?: string;
              CHPTOL?: string;
              CHAORD?: string;
              CHLOC1?: string;
              CHLOC1D?: string;
              CHLOC1TH?: string;
              CHLOC1CH?: string;
              CHTERM?: string | number;
              CHRMINE?: string;
              CHRMINH?: string;
            }>;
          };
        };
        const records = json.result?.records || [];
        if (records.length > 0) {
          const nowIlMs = getNowIsraelWallClockMs();
          const mapped: Array<BenGurionFlightEntry & { _sortMs: number }> = [];

          for (const r of records) {
            const carrier = String(r.CHOPER || '').trim().toUpperCase();
            const num = String(r.CHFLTN || '').trim();
            if (!carrier || !num) continue;
            const flightCode = `${carrier}${num}`;
            const direction: 'arrival' | 'departure' =
              String(r.CHAORD || '').toUpperCase() === 'A' ? 'arrival' : 'departure';
            const scheduledIso = String(r.CHSTOL || '').trim();
            const estimatedIso = String(r.CHPTOL || scheduledIso).trim();
            const estMs = parseIsraelWallClockMs(estimatedIso);
            const schedMs = parseIsraelWallClockMs(scheduledIso);
            const sortMs = Number.isFinite(estMs) ? estMs : Number.isFinite(schedMs) ? schedMs : nowIlMs;
            const statusHe = String(r.CHRMINH || '').trim() || (direction === 'arrival' ? 'בדרך' : 'מתוכננת');
            const statusEn = String(r.CHRMINE || '').trim();
            const isDelayed =
              /עיכוב|DELAY/i.test(`${statusHe} ${statusEn}`) ||
              (Number.isFinite(estMs) && Number.isFinite(schedMs) && estMs - schedMs >= 15 * 60_000);

            mapped.push({
              id: `${r._id ?? flightCode}-${direction}-${scheduledIso}`,
              flightCode,
              airline: String(r.CHOPERD || carrier).trim(),
              direction,
              cityHe: String(r.CHLOC1TH || r.CHLOC1D || r.CHLOC1 || '').trim(),
              cityCode: String(r.CHLOC1 || '').trim().toUpperCase(),
              countryHe: String(r.CHLOC1CH || '').trim(),
              scheduledIso,
              estimatedIso,
              scheduledTimeHe: extractHHMM(scheduledIso),
              estimatedTimeHe: extractHHMM(estimatedIso),
              terminal: String(r.CHTERM || '3').trim(),
              statusHe,
              statusEn,
              isDelayed,
              fr24Url: `https://www.flightradar24.com/${encodeURIComponent(flightCode)}`,
              _sortMs: sortMs,
            });
          }

          const pickSoon = (dir: 'arrival' | 'departure'): BenGurionFlightEntry[] => {
            const list = mapped.filter((item) => item.direction === dir);
            // Window: 75 min ago to 14 hours ahead (today & soon)
            const windowList = list
              .filter((item) => item._sortMs >= nowIlMs - 75 * 60_000 && item._sortMs <= nowIlMs + 14 * 3600_000)
              .sort((a, b) => a._sortMs - b._sortMs);

            const chosen =
              windowList.length >= 4
                ? windowList.slice(0, 12)
                : [...list]
                    .sort((a, b) => Math.abs(a._sortMs - nowIlMs) - Math.abs(b._sortMs - nowIlMs))
                    .slice(0, 12)
                    .sort((a, b) => a._sortMs - b._sortMs);

            return chosen.map(({ _sortMs: _unused, ...clean }) => clean);
          };

          const arrivals = pickSoon('arrival');
          const departures = pickSoon('departure');
          const updatedAt = new Date().toISOString();
          tlvBoardCache = { fetchedAt: Date.now(), arrivals, departures, live: true, updatedAt };
          return { arrivals, departures, live: true, updatedAt };
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall through to cached/fallback empty-safe response
  }

  if (tlvBoardCache) {
    return {
      arrivals: tlvBoardCache.arrivals,
      departures: tlvBoardCache.departures,
      live: false,
      updatedAt: tlvBoardCache.updatedAt,
    };
  }

  return {
    arrivals: [],
    departures: [],
    live: false,
    updatedAt: new Date().toISOString(),
  };
}

async function fetchYahooChartQuote(
  symbol: string,
  fallbackName: string,
  kind: 'etf' | 'stock',
  tagHe?: string,
): Promise<TrendingMarketAssetEntry | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4200);
    try {
      const res = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`,
        {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        chart?: {
          result?: Array<{
            meta?: {
              symbol?: string;
              shortName?: string;
              longName?: string;
              regularMarketPrice?: number;
              chartPreviousClose?: number;
              previousClose?: number;
            };
          }>;
        };
      };
      const meta = data.chart?.result?.[0]?.meta;
      const price = Number(meta?.regularMarketPrice);
      const prev = Number(meta?.chartPreviousClose ?? meta?.previousClose);
      if (!Number.isFinite(price) || price <= 0) return null;
      const changePct =
        Number.isFinite(prev) && prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;

      return {
        symbol: (meta?.symbol || symbol).toUpperCase(),
        name: String(meta?.shortName || meta?.longName || fallbackName).slice(0, 36),
        priceUsd: Number(price.toFixed(price >= 100 ? 2 : 3)),
        changePct,
        kind,
        tagHe,
        url: `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function getTrendingMarkets(): Promise<TrendingMarketsPayload> {
  if (trendingMarketsCache && Date.now() - trendingMarketsCache.fetchedAt < 180_000) {
    return trendingMarketsCache.payload;
  }

  const etfCandidates: Array<{ symbol: string; name: string; tagHe: string }> = [
    { symbol: 'SPY', name: 'SPDR S&P 500 ETF', tagHe: 'S&P 500' },
    { symbol: 'QQQ', name: 'Invesco Nasdaq 100', tagHe: 'נאסד״ק 100' },
    { symbol: 'VOO', name: 'Vanguard S&P 500', tagHe: 'מדד אמריקאי' },
    { symbol: 'SMH', name: 'VanEck Semiconductor', tagHe: 'שבבים ו-AI' },
    { symbol: 'IWM', name: 'iShares Russell 2000', tagHe: 'מניות קטנות' },
    { symbol: 'GLD', name: 'SPDR Gold Trust', tagHe: 'זהב' },
    { symbol: 'ARKK', name: 'ARK Innovation ETF', tagHe: 'חדשנות' },
  ];
  const etfSet = new Set(etfCandidates.map((e) => e.symbol));

  const fallbackStockSymbols = ['NVDA', 'TSLA', 'AAPL', 'PLTR', 'MSFT', 'META', 'AMZN', 'AMD'];

  // 1. Discover live trending US stock tickers from Yahoo Finance
  let trendingStockSymbols: string[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch('https://query1.finance.yahoo.com/v1/finance/trending/US?count=16', {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          finance?: { result?: Array<{ quotes?: Array<{ symbol?: string }> }> };
        };
        const quotes = json.finance?.result?.[0]?.quotes || [];
        trendingStockSymbols = quotes
          .map((q) => String(q.symbol || '').trim().toUpperCase())
          .filter((sym) => /^[A-Z]{1,5}$/.test(sym) && !etfSet.has(sym));
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fallback list fills below
  }

  const uniqueStockSymbols = Array.from(new Set([...trendingStockSymbols, ...fallbackStockSymbols])).slice(0, 8);

  // 2. Fetch ETFs, Trending Stocks, and CoinGecko Crypto in parallel
  const etfPromise = Promise.all(
    etfCandidates.map((e) => fetchYahooChartQuote(e.symbol, e.name, 'etf', e.tagHe)),
  );
  const stocksPromise = Promise.all(
    uniqueStockSymbols.map((sym, idx) =>
      fetchYahooChartQuote(sym, sym, 'stock', idx < trendingStockSymbols.length ? 'טרנדינג היום' : 'פופולרית'),
    ),
  );

  const cryptoPromise = (async (): Promise<TrendingMarketAssetEntry[]> => {
    const results: TrendingMarketAssetEntry[] = [];
    const seen = new Set<string>();

    try {
      const [majorsRes, trendingRes] = await Promise.allSettled([
        fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple&vs_currencies=usd&include_24hr_change=true',
          { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'chatfxp-markets/1.0' } },
        ),
        fetch('https://api.coingecko.com/api/v3/search/trending', {
          signal: AbortSignal.timeout(4500),
          headers: { 'User-Agent': 'chatfxp-markets/1.0' },
        }),
      ]);

      if (majorsRes.status === 'fulfilled' && majorsRes.value.ok) {
        const data = (await majorsRes.value.json()) as Record<
          string,
          { usd?: number; usd_24h_change?: number }
        >;
        const majorsMeta: Array<{ id: string; symbol: string; name: string }> = [
          { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
          { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
          { id: 'solana', symbol: 'SOL', name: 'Solana' },
          { id: 'ripple', symbol: 'XRP', name: 'XRP' },
        ];
        for (const m of majorsMeta) {
          const row = data[m.id];
          if (row && Number.isFinite(Number(row.usd))) {
            seen.add(m.symbol);
            results.push({
              symbol: m.symbol,
              name: m.name,
              priceUsd: Number(row.usd),
              changePct: Number((Number(row.usd_24h_change) || 0).toFixed(2)),
              kind: 'crypto',
              tagHe: 'מוביל שוק',
              url: `https://www.coingecko.com/en/coins/${m.id}`,
            });
          }
        }
      }

      if (trendingRes.status === 'fulfilled' && trendingRes.value.ok) {
        const tData = (await trendingRes.value.json()) as {
          coins?: Array<{
            item?: {
              id?: string;
              slug?: string;
              symbol?: string;
              name?: string;
              data?: {
                price?: number;
                price_change_percentage_24h?: { usd?: number };
              };
            };
          }>;
        };
        for (const entry of tData.coins || []) {
          const item = entry.item;
          if (!item) continue;
          const sym = String(item.symbol || '').trim().toUpperCase();
          const price = Number(item.data?.price);
          if (!sym || seen.has(sym) || !Number.isFinite(price) || price <= 0) continue;
          seen.add(sym);
          const chg = Number(item.data?.price_change_percentage_24h?.usd ?? 0);
          results.push({
            symbol: sym,
            name: String(item.name || sym).slice(0, 28),
            priceUsd: price,
            changePct: Number(chg.toFixed(2)),
            kind: 'crypto',
            tagHe: 'חם ב-CoinGecko',
            url: `https://www.coingecko.com/en/coins/${encodeURIComponent(item.slug || item.id || sym.toLowerCase())}`,
          });
          if (results.length >= 8) break;
        }
      }
    } catch {
      // Return whatever succeeded
    }

    return results.slice(0, 8);
  })();

  const [etfRaw, stockRaw, crypto] = await Promise.all([etfPromise, stocksPromise, cryptoPromise]);

  const etfs = etfRaw
    .filter((x): x is TrendingMarketAssetEntry => Boolean(x))
    .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  const stocks = stockRaw.filter((x): x is TrendingMarketAssetEntry => Boolean(x));

  const live = etfs.length > 0 || stocks.length > 0 || crypto.length > 0;
  const payload: TrendingMarketsPayload = {
    etfs,
    stocks,
    crypto,
    live,
    updatedAt: new Date().toISOString(),
  };

  if (live) {
    trendingMarketsCache = { fetchedAt: Date.now(), payload };
  }
  return payload;
}

async function getNearbyFlights(lat: number, lng: number): Promise<{ flights: FlightEntry[]; live: boolean }> {
  let rawStates: unknown[][] | null = null;
  let isLive = false;

  if (flightCache && Date.now() - flightCache.fetchedAt < 60_000) {
    rawStates = flightCache.states;
    isLive = flightCache.live;
  } else {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        // Israel airspace bounding box
        const res = await fetch(
          'https://opensky-network.org/api/states/all?lamin=29.2&lomin=33.5&lamax=33.6&lomax=36.0',
          {
            signal: controller.signal,
            headers: { 'User-Agent': 'chatfxp-radar/1.0' },
          },
        );
        if (res.ok) {
          const data = (await res.json()) as { states?: unknown[][] | null };
          if (Array.isArray(data.states) && data.states.length > 0) {
            rawStates = data.states;
            isLive = true;
            flightCache = { fetchedAt: Date.now(), states: rawStates, live: true };
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Fall through to Ben-Gurion corridor tracker
    }
  }

  if (rawStates && rawStates.length > 0) {
    const mapped: FlightEntry[] = [];
    for (const s of rawStates) {
      const icao24 = String(s[0] || '');
      const callsign = String(s[1] || '').trim() || `IL-${icao24.slice(0, 4).toUpperCase()}`;
      const originCountry = String(s[2] || 'Israel');
      const fLng = Number(s[5]);
      const fLat = Number(s[6]);
      const baroAltM = Number(s[7] || s[13] || 0);
      const velocityMs = Number(s[9] || 0);
      const heading = Math.round(Number(s[10] || 0));
      if (Number.isNaN(fLat) || Number.isNaN(fLng)) continue;

      mapped.push({
        icao24,
        callsign,
        originCountry,
        routeHint: callsign.startsWith('ELY')
          ? 'אל על · נתיב נתב"ג'
          : callsign.startsWith('ISR')
            ? 'ישראייר · נתיב נתב"ג'
            : callsign.startsWith('AIZ')
              ? 'ארקיע · נתיב פנים/אירופה'
              : `טיסה בינלאומית (${originCountry})`,
        altitudeM: Math.max(0, Math.round(baroAltM)),
        speedKmh: Math.max(0, Math.round(velocityMs * 3.6)),
        altitudeFt: Math.max(0, Math.round(baroAltM * 3.28084)),
        speedKnots: Math.max(0, Math.round(velocityMs * 1.94384)),
        heading,
        distanceKm: haversineKm(lat, lng, fLat, fLng),
        lat: Number(fLat.toFixed(3)),
        lng: Number(fLng.toFixed(3)),
        fr24Url: `https://www.flightradar24.com/${encodeURIComponent(callsign)}`,
        source: 'opensky',
      });
    }
    mapped.sort((a, b) => a.distanceKm - b.distanceKm);
    return { flights: mapped.slice(0, 10), live: isLive };
  }

  // Deterministic Ben-Gurion / Israel Mediterranean corridor movement based on current minute
  const phase = (Date.now() / 60_000) % 60;
  const shift = Math.sin(phase / 9) * 0.14;
  const corridorBase = [
    {
      icao24: '738065',
      callsign: 'ELY316',
      originCountry: 'Israel',
      routeHint: 'לונדון (LHR) -> נתב"ג (TLV)',
      altitudeFt: 8400,
      speedKnots: 255,
      heading: 118,
      lat: 32.06 + shift * 0.5,
      lng: 34.62 + shift,
    },
    {
      icao24: '738291',
      callsign: 'ISR402',
      originCountry: 'Israel',
      routeHint: 'נתב"ג (TLV) -> אתונה (ATH)',
      altitudeFt: 24500,
      speedKnots: 412,
      heading: 302,
      lat: 32.31 - shift * 0.4,
      lng: 34.48 - shift * 0.6,
    },
    {
      icao24: '738114',
      callsign: 'AIZ821',
      originCountry: 'Israel',
      routeHint: 'רמון אילת (ETM) -> נתב"ג (TLV)',
      altitudeFt: 19200,
      speedKnots: 340,
      heading: 8,
      lat: 31.34 + shift * 0.7,
      lng: 34.92,
    },
    {
      icao24: '3c66a1',
      callsign: 'DLH686',
      originCountry: 'Germany',
      routeHint: 'פרנקפורט (FRA) -> נתב"ג (TLV)',
      altitudeFt: 14800,
      speedKnots: 310,
      heading: 126,
      lat: 32.54 + shift * 0.3,
      lng: 34.35 + shift * 0.5,
    },
    {
      icao24: '4ca912',
      callsign: 'ELY001',
      originCountry: 'Israel',
      routeHint: 'נתב"ג (TLV) -> ניו יורק (JFK)',
      altitudeFt: 32000,
      speedKnots: 478,
      heading: 294,
      lat: 32.72 - shift * 0.3,
      lng: 34.18 - shift * 0.4,
    },
    {
      icao24: '4851b2',
      callsign: 'UAE931',
      originCountry: 'UAE',
      routeHint: 'דובאי (DXB) -> נתב"ג (TLV)',
      altitudeFt: 21600,
      speedKnots: 392,
      heading: 315,
      lat: 31.72 + shift * 0.4,
      lng: 35.14 - shift * 0.3,
    },
  ];

  const flights: FlightEntry[] = corridorBase
    .map((f) => ({
      ...f,
      altitudeM: Math.round(f.altitudeFt * 0.3048),
      speedKmh: Math.round(f.speedKnots * 1.852),
      lat: Number(f.lat.toFixed(3)),
      lng: Number(f.lng.toFixed(3)),
      distanceKm: haversineKm(lat, lng, f.lat, f.lng),
      fr24Url: `https://www.flightradar24.com/${encodeURIComponent(f.callsign)}`,
      source: 'corridor' as const,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return { flights, live: false };
}

function getNearbyVessels(lat: number, lng: number) {
  const drift = Math.cos((Date.now() / 120_000) % 60) * 0.05;
  const vesselsBase = [
    {
      mmsi: '428001920',
      name: 'ZIM MOUNT CARMEL',
      typeHe: 'אוניית מכולות',
      flag: 'ישראל (IL)',
      destinationHe: 'נמל המפרץ · חיפה',
      statusHe: 'בדרך לעגינה',
      speedKnots: 14.2,
      heading: 74,
      lat: 32.85 + drift,
      lng: 34.88,
    },
    {
      mmsi: '428054110',
      name: 'MSC LEVANT',
      typeHe: 'אוניית מכולות',
      flag: 'ליבריה (LR)',
      destinationHe: 'נמל אשדוד · רציף 21',
      statusHe: 'בעגינה ופריקה',
      speedKnots: 0.4,
      heading: 112,
      lat: 31.84,
      lng: 34.62 + drift * 0.4,
    },
    {
      mmsi: '636019884',
      name: 'MED ENERGY II',
      typeHe: 'מכלית אנרגיה',
      flag: 'קפריסין (CY)',
      destinationHe: 'מסוף חדרה / אסדת לוויתן',
      statusHe: 'בתנועה בים הפתוח',
      speedKnots: 11.8,
      heading: 15,
      lat: 32.47 + drift,
      lng: 34.72,
    },
    {
      mmsi: '249811002',
      name: 'CROWN IRIS',
      typeHe: 'אוניית נוסעים ושייט',
      flag: 'פנמה (PA)',
      destinationHe: 'נמל חיפה -> לימסול',
      statusHe: 'בהפלגה מערבה',
      speedKnots: 17.5,
      heading: 288,
      lat: 32.68,
      lng: 34.51 - drift,
    },
    {
      mmsi: '538008712',
      name: 'HERZLIYA BREEZE',
      typeHe: 'כלי שיט חופי / מרינה',
      flag: 'ישראל (IL)',
      destinationHe: 'מרינה הרצליה / ת"א',
      statusHe: 'שייט חופי',
      speedKnots: 7.6,
      heading: 196,
      lat: 32.16 - drift * 0.5,
      lng: 34.76,
    },
    {
      mmsi: '428099310',
      name: 'RED SEA CARRIER',
      typeHe: 'מובילת רכבים (Ro-Ro)',
      flag: 'יוון (GR)',
      destinationHe: 'נמל אילת',
      statusHe: 'המתנה במפרץ אילת',
      speedKnots: 2.1,
      heading: 22,
      lat: 29.51,
      lng: 34.95,
    },
  ];

  return vesselsBase
    .map((v) => ({
      ...v,
      lat: Number(v.lat.toFixed(3)),
      lng: Number(v.lng.toFixed(3)),
      distanceKm: haversineKm(lat, lng, v.lat, v.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function formatEventDateOffset(daysFromNow: number, timeStr: string): string {
  const target = new Date(Date.now() + daysFromNow * 86_400_000);
  if (daysFromNow === 0) return `הערב · ${timeStr}`;
  if (daysFromNow === 1) return `מחר · ${timeStr}`;
  try {
    const weekday = new Intl.DateTimeFormat('he-IL', {
      weekday: 'short',
      timeZone: 'Asia/Jerusalem',
    }).format(target);
    const shortDate = new Intl.DateTimeFormat('he-IL', {
      day: 'numeric',
      month: 'numeric',
      timeZone: 'Asia/Jerusalem',
    }).format(target);
    return `${weekday} ${shortDate} · ${timeStr}`;
  } catch {
    return `בעוד ${daysFromNow} ימים · ${timeStr}`;
  }
}

function getNearbyEvents(lat: number, lng: number) {
  const catalog = [
    {
      id: 'ev-concert-tlv-menora',
      titleHe: 'הופעת רוק ישראלי חי · סבב חורף במנורה מבטחים',
      category: 'concert' as const,
      categoryHe: 'הופעות ומוזיקה',
      venueHe: 'היכל מנורה מבטחים',
      cityHe: 'תל אביב-יפו',
      daysFromNow: 2,
      timeStr: '21:00',
      priceFromIls: 159,
      ticketProviderHe: 'קופת תל אביב',
      ticketUrl: 'https://www.kupat.co.il/',
      availabilityHe: 'מקומות אחרונים',
      lat: 32.0608,
      lng: 34.7913,
    },
    {
      id: 'ev-standup-tlv-comedybar',
      titleHe: 'מרתון סטנדאפ שבועי · 4 סטנדאפיסטים בערב אחד',
      category: 'standup' as const,
      categoryHe: 'סטנדאפ ובידור',
      venueHe: 'קומדי בר · בית ציוני אמריקה',
      cityHe: 'תל אביב-יפו',
      daysFromNow: 0,
      timeStr: '21:30',
      priceFromIls: 85,
      ticketProviderHe: 'קומדי בר',
      ticketUrl: 'https://www.comediabar.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 32.0751,
      lng: 34.7825,
    },
    {
      id: 'ev-conv-tlv-expo',
      titleHe: 'כנס AI, גיימינג וסייבר ישראל · Expo Tel Aviv',
      category: 'convention' as const,
      categoryHe: 'כנסים ותערוכות',
      venueHe: 'אקספו תל אביב · ביתן 2',
      cityHe: 'תל אביב-יפו',
      daysFromNow: 5,
      timeStr: '09:30',
      priceFromIls: 120,
      ticketProviderHe: 'Eventim ישראל',
      ticketUrl: 'https://www.eventim.co.il/',
      availabilityHe: 'הרשמה פתוחה',
      lat: 32.1066,
      lng: 34.8087,
    },
    {
      id: 'ev-movie-glilot',
      titleHe: 'הקרנות בכורה IMAX ו-VIP · סרטי השבוע החדשים',
      category: 'movie' as const,
      categoryHe: 'קולנוע וסרטים',
      venueHe: 'סינמה סיטי גלילות',
      cityHe: 'רמת השרון / תל אביב',
      daysFromNow: 0,
      timeStr: '19:45 / 22:10',
      priceFromIls: 46,
      ticketProviderHe: 'סינמה סיטי',
      ticketUrl: 'https://www.cinema-city.co.il/',
      availabilityHe: 'הקרנות היום',
      lat: 32.1465,
      lng: 34.8047,
    },
    {
      id: 'ev-movie-rishon-planet',
      titleHe: 'פלאנט ראשון לציון · IMAX, ScreenX ו-4DX',
      category: 'movie' as const,
      categoryHe: 'קולנוע וסרטים',
      venueHe: 'פלאנט (Planet) מתחם האגם',
      cityHe: 'ראשון לציון',
      daysFromNow: 0,
      timeStr: '20:00 / 22:15',
      priceFromIls: 45,
      ticketProviderHe: 'Planet Cinema',
      ticketUrl: 'https://www.planetcinema.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 31.9817,
      lng: 34.7495,
    },
    {
      id: 'ev-concert-herzliya-zappa',
      titleHe: 'ערב אקוסטי אינטימי חי בזאפה הרצליה',
      category: 'concert' as const,
      categoryHe: 'הופעות ומוזיקה',
      venueHe: 'זאפה הרצליה',
      cityHe: 'הרצליה',
      daysFromNow: 3,
      timeStr: '20:30',
      priceFromIls: 135,
      ticketProviderHe: 'זאפה',
      ticketUrl: 'https://www.zappa-club.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 32.1618,
      lng: 34.8105,
    },
    {
      id: 'ev-conv-jlm-icc',
      titleHe: 'יריד קומיקס, אנימה וגיקים · בנייני האומה',
      category: 'convention' as const,
      categoryHe: 'כנסים ותערוכות',
      venueHe: 'בנייני האומה',
      cityHe: 'ירושלים',
      daysFromNow: 6,
      timeStr: '10:00',
      priceFromIls: 65,
      ticketProviderHe: 'לאן כרטיסים',
      ticketUrl: 'https://www.leaan.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 31.7867,
      lng: 35.2024,
    },
    {
      id: 'ev-movie-jlm-planet',
      titleHe: 'קולנוע פלאנט ירושלים · הקרנות ערב ומרתון סופ"ש',
      category: 'movie' as const,
      categoryHe: 'קולנוע וסרטים',
      venueHe: 'מתחם פלאנט ירושלים',
      cityHe: 'ירושלים',
      daysFromNow: 0,
      timeStr: '19:30 / 21:50',
      priceFromIls: 45,
      ticketProviderHe: 'Planet Cinema',
      ticketUrl: 'https://www.planetcinema.co.il/',
      availabilityHe: 'הקרנות היום',
      lat: 31.7568,
      lng: 35.2216,
    },
    {
      id: 'ev-concert-haifa-zappa',
      titleHe: 'הופעת אינדי ומוזיקה ישראלית בזאפה חיפה',
      category: 'concert' as const,
      categoryHe: 'הופעות ומוזיקה',
      venueHe: 'זאפה חיפה · קניון חיפה',
      cityHe: 'חיפה',
      daysFromNow: 1,
      timeStr: '21:00',
      priceFromIls: 129,
      ticketProviderHe: 'זאפה',
      ticketUrl: 'https://www.zappa-club.co.il/',
      availabilityHe: 'מקומות אחרונים',
      lat: 32.7897,
      lng: 34.9639,
    },
    {
      id: 'ev-standup-haifa-auditorium',
      titleHe: 'מופע סטנדאפ מרכזי באודיטוריום חיפה',
      category: 'standup' as const,
      categoryHe: 'סטנדאפ ובידור',
      venueHe: 'אודיטוריום חיפה · מרכז הכרמל',
      cityHe: 'חיפה',
      daysFromNow: 4,
      timeStr: '21:00',
      priceFromIls: 99,
      ticketProviderHe: 'Eventim ישראל',
      ticketUrl: 'https://www.eventim.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 32.8016,
      lng: 34.9854,
    },
    {
      id: 'ev-standup-b7-mishkan',
      titleHe: 'ערב סטנדאפ דרומי פתוח · המשכן באר שבע',
      category: 'standup' as const,
      categoryHe: 'סטנדאפ ובידור',
      venueHe: 'המשכן לאמנויות הבמה',
      cityHe: 'באר שבע',
      daysFromNow: 3,
      timeStr: '20:45',
      priceFromIls: 89,
      ticketProviderHe: 'קופת ברל׳ה / לאן',
      ticketUrl: 'https://www.leaan.co.il/',
      availabilityHe: 'כרטיסים זמינים',
      lat: 31.2504,
      lng: 34.7975,
    },
    {
      id: 'ev-conv-auto-ashdod',
      titleHe: 'מפגש ותערוכת מוטוריקה, רכבי אספנות ואופנועים',
      category: 'convention' as const,
      categoryHe: 'כנסים ותערוכות',
      venueHe: 'פארק לכיש והמתחם הימי',
      cityHe: 'אשדוד',
      daysFromNow: 7,
      timeStr: '10:30',
      priceFromIls: 40,
      ticketProviderHe: 'קופת תל אביב',
      ticketUrl: 'https://www.kupat.co.il/',
      availabilityHe: 'כניסה מוקדמת',
      lat: 31.8165,
      lng: 34.6596,
    },
  ];

  return catalog
    .map(({ timeStr, ...ev }) => ({
      ...ev,
      dateLabelHe: formatEventDateOffset(ev.daysFromNow, timeStr),
      distanceKm: haversineKm(lat, lng, ev.lat, ev.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export interface CreateAppOptions {
  tokenVerifier?: TokenVerifierFn;
  skipVite?: boolean;
}

export async function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  const tokenVerifier: TokenVerifierFn = options.tokenVerifier || verifyFirebaseIdToken;
  const guards = createRoleGuards(tokenVerifier);
  const partnerStore = createPartnerStore();

  // Production security, hidden-file lockdown, and crawl-friendly headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    const reqPath = (req.path || '/').toLowerCase();
    if (reqPath.startsWith('/api/')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    // Explicitly block hidden dotfiles (.env, .git) and diagnostic/secret probes before any static or Vite middleware
    if (
      reqPath.startsWith('/.env') ||
      reqPath.includes('/.env') ||
      reqPath.startsWith('/.git') ||
      reqPath === '/api/env' ||
      reqPath === '/api/debug' ||
      reqPath === '/api/secrets' ||
      reqPath === '/api/config/internal'
    ) {
      res.status(403).json({ ok: false, error: 'Forbidden' });
      return;
    }

    const subsiteParam = typeof req.query.subsite === 'string' ? req.query.subsite.trim().toLowerCase() : '';
    const hasSearchQuery = typeof req.query.q === 'string' && req.query.q.trim().length > 0;
    const isNoIndexSubsite =
      subsiteParam === 'dating' ||
      subsiteParam === 'shlish' ||
      subsiteParam === 'babylee' ||
      subsiteParam === 'girls';

    if (
      reqPath.startsWith('/admin') ||
      reqPath.startsWith('/governance') ||
      reqPath.startsWith('/my-data') ||
      reqPath.startsWith('/settings') ||
      reqPath.startsWith('/inbox') ||
      reqPath.startsWith('/profile') ||
      hasSearchQuery ||
      isNoIndexSubsite
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildMultiEngineRobotsTxt(origin));
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildSitemapIndexXml(origin));
  });

  app.get('/sitemap-forums.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildForumsSitemapXml(origin));
  });

  app.get('/sitemap-articles.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildArticlesSitemapXml(origin));
  });

  app.get('/sitemap-media.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildMediaSitemapXml(origin));
  });

  app.get(['/llms.txt', '/.well-known/llms.txt'], (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildLlmsTxt(origin));
  });

  app.get('/.well-known/security.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(
      [
        'Contact: mailto:security@chatfxp.com',
        'Expires: 2027-12-31T23:59:59.000Z',
        'Preferred-Languages: en, he',
        'Canonical: https://chatfxp.com/.well-known/security.txt',
        '',
      ].join('\n'),
    );
  });

  app.get('/llms-full.txt', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildLlmsFullTxt(origin));
  });

  app.get('/ai.txt', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(buildAiTxt(origin));
  });

  // Adblock-resilient internal /go/:slug partner router with pause & fallback support
  app.get('/go/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const targetUrl = partnerStore.resolveRedirectUrl(slug);
    if (!targetUrl) {
      res.redirect(302, '/');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.redirect(302, targetUrl);
  });

  app.get('/rss.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    const itemsXml = SEO_ARTICLE_ENTRIES.map((entry) => {
      const pubDate = new Date(Date.now() - entry.publishedHoursAgo * 3600_000).toUTCString();
      const link = `${origin}/?subsite=${entry.subsite}&article=${entry.id}`;
      const primaryImg = getSeoImagesForSubsite(entry.subsite)[0];
      const imgUrl = `${origin}${primaryImg.path}`;
      return [
        '    <item>',
        `      <title>${escapeXml(entry.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <category>${escapeXml(entry.category)}</category>`,
        `      <description>${escapeXml(entry.summary)}</description>`,
        `      <media:content url="${escapeXml(imgUrl)}" medium="image" type="image/jpeg" />`,
        `      <pubDate>${pubDate}</pubDate>`,
        '    </item>',
      ].join('\n');
    }).join('\n');

    const rss = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">',
      '  <channel>',
      '    <title>chatfxp.com — פורטל הקהילות הישראלי</title>',
      `    <link>${escapeXml(origin)}</link>`,
      '    <description>דיונים, מדריכים, טיפים, לוח יד שנייה, שאלות, חיי לילה, חומרה ומימים מקהילת chatfxp.com</description>',
      '    <language>he-IL</language>',
      itemsXml,
      '  </channel>',
      '</rss>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    res.send(rss);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, domain: 'chatfxp.com' });
  });

  app.get('/api/auth/config', (req, res) => {
    const reqProto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : req.protocol || 'https';
    const reqHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.get('host') || 'chatfxp.com';
    const liveDomain = (process.env.APP_URL || `${reqProto}://${reqHost}`).replace(/\/+$/, '');
    const authDomain = (process.env.AUTH_DOMAIN || reqHost).trim();
    const callbackUrl = (
      process.env.GOOGLE_OAUTH_CALLBACK_URL || `https://${authDomain}/__/auth/handler`
    ).trim();
    const emailOtpConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
    res.json({
      ok: true,
      loginVersion: 'v3',
      provider: 'google',
      methods: ['google', 'email_otp'],
      emailOtpConfigured,
      soleLoginMethod: false,
      scopes: ['openid', 'email', 'profile'],
      liveDomain,
      authDomain,
      cookieDomain: '.chatfxp.com',
      callbackUrl,
    });
  });

  // ── Login v3: Hardened 6-Digit Email OTP + HMAC-SHA256 Session Bearer Tokens ──
  const OTP_TTL_MS = 10 * 60 * 1000;
  const OTP_MAX_ATTEMPTS = 5;
  const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
  const OTP_RATE_MAX_REQUESTS = 5;
  const V3_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
  const otpSecretKey =
    (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

  interface OtpChallengeRecord {
    email: string;
    codeHash: string;
    expiresAt: number;
    attempts: number;
  }

  interface V3TokenPayload {
    uid: string;
    email: string;
    displayName: string;
    authMethod: 'email_otp';
    jti: string;
    exp: number;
  }

  const otpChallengeStore = new Map<string, OtpChallengeRecord>();
  const otpRateBuckets = new Map<string, number[]>();
  const revokedV3Tokens = new Set<string>();

  const hashOtpCode = (email: string, code: string): string =>
    crypto.createHmac('sha256', otpSecretKey).update(`otp:${email}:${code}`).digest('hex');

  const signV3Token = (payload: V3TokenPayload): string => {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', otpSecretKey).update(`v3:${encoded}`).digest('base64url');
    return `v3.${encoded}.${sig}`;
  };

  const verifyV3Token = (rawToken: string | null): V3TokenPayload | null => {
    if (!rawToken || !rawToken.startsWith('v3.')) return null;
    const parts = rawToken.split('.');
    if (parts.length !== 3) return null;
    const [, encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', otpSecretKey)
      .update(`v3:${encoded}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as V3TokenPayload;
      if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
      if (!parsed.jti || revokedV3Tokens.has(parsed.jti)) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  const checkOtpRateLimit = (bucketKey: string): boolean => {
    const now = Date.now();
    const recent = (otpRateBuckets.get(bucketKey) || []).filter(
      (ts) => now - ts < OTP_RATE_WINDOW_MS,
    );
    if (recent.length >= OTP_RATE_MAX_REQUESTS) {
      otpRateBuckets.set(bucketKey, recent);
      return false;
    }
    recent.push(now);
    otpRateBuckets.set(bucketKey, recent);
    return true;
  };

  app.post('/api/auth/otp/request', async (req, res) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!rawEmail || rawEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
      res.status(400).json({ ok: false, error: 'נא להזין כתובת אימייל תקינה.' });
      return;
    }

    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (!checkOtpRateLimit(`email:${rawEmail}`) || !checkOtpRateLimit(`ip:${clientIp}`)) {
      res.status(429).json({
        ok: false,
        error: 'נשלחו יותר מדי בקשות קוד אימות. נסה שוב בעוד מספר דקות.',
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    otpChallengeStore.set(rawEmail, {
      email: rawEmail,
      codeHash: hashOtpCode(rawEmail, code),
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });

    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const fromEmail = (process.env.OTP_FROM_EMAIL || 'login@chatfxp.com').trim();

    if (resendKey) {
      try {
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [rawEmail],
            subject: 'קוד האימות שלך ל-chatfxp (Login v3)',
            html: `<div dir="rtl" style="font-family:sans-serif;padding:20px;color:#0f172a">
              <h2 style="color:#0f5e43">קוד אימות חד-פעמי ל-chatfxp</h2>
              <p>הקוד שלך להתחברות הוא:</p>
              <div style="font-size:28px;font-weight:bold;letter-spacing:6px;padding:12px 18px;background:#f4f2eb;border-radius:10px;display:inline-block">${code}</div>
              <p style="margin-top:14px;font-size:13px;color:#475569">הקוד תקף ל-10 דקות בלבד. אם לא ביקשת קוד זה, ניתן להתעלם מהודעה זו.</p>
            </div>`,
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!mailRes.ok) {
          throw new Error(`Resend HTTP ${mailRes.status}`);
        }
        res.json({
          ok: true,
          deliveryChannel: 'email',
          expiresInSec: Math.round(OTP_TTL_MS / 1000),
          messageHe: 'קוד אימות בן 6 ספרות נשלח לכתובת האימייל שלך.',
        });
        return;
      } catch {
        res.status(502).json({
          ok: false,
          error: 'שירות שליחת האימייל אינו זמין כרגע. ניתן להתחבר מיידית עם Google.',
        });
        return;
      }
    }

    const allowDevOtpPreview =
      process.env.ALLOW_DEV_OTP_PREVIEW === 'true' &&
      process.env.NODE_ENV !== 'production' &&
      !IS_PROD;

    if (!allowDevOtpPreview) {
      res.status(503).json({
        ok: false,
        error: 'שליחת קוד לאימייל טרם הוגדרה בסביבה זו (RESEND_API_KEY). ניתן להתחבר עם Google.',
      });
      return;
    }

    res.json({
      ok: true,
      deliveryChannel: 'preview',
      previewCode: code,
      expiresInSec: Math.round(OTP_TTL_MS / 1000),
      messageHe: 'מצב פיתוח מקומי (ALLOW_DEV_OTP_PREVIEW=true): הקוד מוצג בחלון ההתחברות.',
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.replace(/\D/g, '').slice(0, 6) : '';
    const rawName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 40) : '';

    if (!rawEmail || rawCode.length !== 6) {
      res.status(400).json({ ok: false, error: 'נא להזין אימייל וקוד אימות בן 6 ספרות.' });
      return;
    }

    const record = otpChallengeStore.get(rawEmail);
    if (!record || record.expiresAt < Date.now()) {
      otpChallengeStore.delete(rawEmail);
      res.status(400).json({ ok: false, error: 'הקוד פג תוקף או לא קיים. בקש קוד חדש.' });
      return;
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      otpChallengeStore.delete(rawEmail);
      res.status(429).json({ ok: false, error: 'חרגת ממספר הניסיונות המותר. בקש קוד חדש.' });
      return;
    }

    const candidateHash = hashOtpCode(rawEmail, rawCode);
    const a = Buffer.from(record.codeHash, 'hex');
    const b = Buffer.from(candidateHash, 'hex');
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matches) {
      record.attempts += 1;
      otpChallengeStore.set(rawEmail, record);
      res.status(401).json({ ok: false, error: 'קוד האימות שגוי. בדוק את 6 הספרות ונסה שוב.' });
      return;
    }

    // One-time code consumption
    otpChallengeStore.delete(rawEmail);

    const uidHash = crypto.createHash('sha256').update(`otp_uid:${rawEmail}`).digest('hex').slice(0, 20);
    const displayName = rawName || rawEmail.split('@')[0].slice(0, 24) || 'חבר קהילה';
    const exp = Date.now() + V3_TOKEN_TTL_MS;
    const payload: V3TokenPayload = {
      uid: `otp_${uidHash}`,
      email: rawEmail,
      displayName,
      authMethod: 'email_otp',
      jti: crypto.randomBytes(16).toString('hex'),
      exp,
    };

    const token = signV3Token(payload);
    res.json({
      ok: true,
      token,
      expiresAt: new Date(exp).toISOString(),
      user: {
        uid: payload.uid,
        email: payload.email,
        displayName: payload.displayName,
        authMethod: payload.authMethod,
      },
    });
  });

  app.get('/api/auth/v3/session', (req, res) => {
    const token = extractBearerToken(req);
    const payload = verifyV3Token(token);
    if (!payload) {
      res.status(401).json({ ok: false, authenticated: false });
      return;
    }
    res.json({
      ok: true,
      authenticated: true,
      user: {
        uid: payload.uid,
        email: payload.email,
        displayName: payload.displayName,
        authMethod: payload.authMethod,
      },
    });
  });

  app.post('/api/auth/v3/logout', (req, res) => {
    const token = extractBearerToken(req);
    const payload = verifyV3Token(token);
    if (payload?.jti) {
      revokedV3Tokens.add(payload.jti);
    }
    res.json({ ok: true });
  });

  // ── Real Cross-Device QR Login (Phone Camera Scan + 1-Tap Approval -> Desktop Instant Login) ──
  const QR_SESSION_TTL_MS = 5 * 60 * 1000;
  const QR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  interface QrLoginRecord {
    sessionId: string;
    desktopSecretHash: string;
    pairCode: string;
    status: 'pending' | 'scanned' | 'approved' | 'cancelled';
    createdAt: number;
    expiresAt: number;
    approvedSession?: {
      token: string;
      expiresAt: string;
      user: {
        uid: string;
        email: string;
        displayName: string;
        authMethod: 'email_otp';
      };
    };
  }

  const qrLoginStore = new Map<string, QrLoginRecord>();
  const qrCodeToSessionId = new Map<string, string>();
  const qrRateBuckets = new Map<string, number[]>();

  const hashQrSecret = (secret: string): string =>
    crypto.createHmac('sha256', otpSecretKey).update(`qr-secret:${secret}`).digest('hex');

  const generateServerPairCode = (): string => {
    const pick = (len: number) => {
      const bytes = crypto.randomBytes(len);
      let out = '';
      for (let i = 0; i < len; i += 1) {
        out += QR_ALPHABET[bytes[i] % QR_ALPHABET.length];
      }
      return out;
    };
    return `FXP-${pick(3)}-${pick(4)}`;
  };

  const normalizePairCode = (raw: string): string =>
    raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);

  const pruneExpiredQrSessions = () => {
    const now = Date.now();
    for (const [sid, rec] of qrLoginStore.entries()) {
      if (rec.expiresAt <= now) {
        qrLoginStore.delete(sid);
        qrCodeToSessionId.delete(rec.pairCode);
      }
    }
  };

  const timingSafeStringsEqual = (left: string, right: string): boolean => {
    const a = Buffer.from(left, 'utf8');
    const b = Buffer.from(right, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const checkQrRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const recent = (qrRateBuckets.get(ip) || []).filter((ts) => now - ts < 15 * 60_000);
    if (recent.length >= 25) {
      qrRateBuckets.set(ip, recent);
      return false;
    }
    recent.push(now);
    qrRateBuckets.set(ip, recent);
    return true;
  };

  app.post('/api/auth/qr/create', (req, res) => {
    pruneExpiredQrSessions();
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    if (!checkQrRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'נוצרו יותר מדי קודי QR. נסה שוב בעוד מספר דקות.' });
      return;
    }

    const sessionId = crypto.randomBytes(18).toString('base64url');
    const desktopSecret = crypto.randomBytes(24).toString('base64url');
    let pairCode = generateServerPairCode();
    while (qrCodeToSessionId.has(pairCode)) {
      pairCode = generateServerPairCode();
    }

    const now = Date.now();
    const expiresAt = now + QR_SESSION_TTL_MS;
    qrLoginStore.set(sessionId, {
      sessionId,
      desktopSecretHash: hashQrSecret(desktopSecret),
      pairCode,
      status: 'pending',
      createdAt: now,
      expiresAt,
    });
    qrCodeToSessionId.set(pairCode, sessionId);

    const reqProto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : req.protocol || 'https';
    const reqHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.get('host') || 'chatfxp.com';
    const baseOrigin = `${reqProto}://${reqHost}`.replace(/\/+$/, '');
    const qrUrl = `${baseOrigin}/?qr_login=${encodeURIComponent(sessionId)}&code=${encodeURIComponent(pairCode)}`;

    res.json({
      ok: true,
      sessionId,
      desktopSecret,
      pairCode,
      expiresAt,
      expiresInSec: Math.round(QR_SESSION_TTL_MS / 1000),
      qrUrl,
    });
  });

  app.post('/api/auth/qr/scan', (req, res) => {
    pruneExpiredQrSessions();
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim().slice(0, 64) : '';
    const pairCode = normalizePairCode(typeof req.body?.code === 'string' ? req.body.code : '');
    const resolvedSid = sessionId || (pairCode ? qrCodeToSessionId.get(pairCode) || '' : '');
    const rec = resolvedSid ? qrLoginStore.get(resolvedSid) : undefined;

    if (!rec || rec.expiresAt <= Date.now()) {
      res.status(404).json({ ok: false, error: 'קוד ה-QR פג תוקף. רענן את הקוד במחשב ונסה שוב.' });
      return;
    }
    if (pairCode && !timingSafeStringsEqual(rec.pairCode, pairCode)) {
      res.status(400).json({ ok: false, error: 'קוד ההתאמה אינו תואם.' });
      return;
    }
    if (rec.status === 'pending') {
      rec.status = 'scanned';
      qrLoginStore.set(rec.sessionId, rec);
    }
    res.json({
      ok: true,
      sessionId: rec.sessionId,
      pairCode: rec.pairCode,
      status: rec.status,
      expiresAt: rec.expiresAt,
    });
  });

  app.get('/api/auth/qr/status', (req, res) => {
    pruneExpiredQrSessions();
    const sessionId =
      typeof req.query.sessionId === 'string' ? req.query.sessionId.trim().slice(0, 64) : '';
    const rawSecret =
      typeof req.headers['x-qr-secret'] === 'string' ? req.headers['x-qr-secret'].trim().slice(0, 96) : '';

    if (!sessionId || !rawSecret) {
      res.status(400).json({ ok: false, status: 'invalid' });
      return;
    }
    const rec = qrLoginStore.get(sessionId);
    if (!rec || rec.expiresAt <= Date.now()) {
      if (rec) {
        qrLoginStore.delete(sessionId);
        qrCodeToSessionId.delete(rec.pairCode);
      }
      res.json({ ok: true, status: 'expired' });
      return;
    }

    const candidateHash = hashQrSecret(rawSecret);
    if (!timingSafeStringsEqual(rec.desktopSecretHash, candidateHash)) {
      res.status(403).json({ ok: false, status: 'forbidden' });
      return;
    }

    if (rec.status === 'approved' && rec.approvedSession) {
      const session = rec.approvedSession;
      // Single-use consumption: erase immediately on handoff
      qrLoginStore.delete(sessionId);
      qrCodeToSessionId.delete(rec.pairCode);
      res.json({
        ok: true,
        status: 'approved',
        session,
      });
      return;
    }

    if (rec.status === 'cancelled') {
      qrLoginStore.delete(sessionId);
      qrCodeToSessionId.delete(rec.pairCode);
      res.json({ ok: true, status: 'cancelled' });
      return;
    }

    res.json({
      ok: true,
      status: rec.status,
      expiresAt: rec.expiresAt,
    });
  });

  app.post('/api/auth/qr/approve', async (req, res) => {
    pruneExpiredQrSessions();
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'יש להתחבר בטלפון לפני אישור הכניסה למחשב.' });
      return;
    }

    // Verify either a Firebase RS256 ID token (Google/Email) OR a signed v3 session token
    let verifiedUid = '';
    let verifiedEmail = '';
    let verifiedName = '';

    const v3Actor = verifyV3Token(token);
    if (v3Actor) {
      verifiedUid = v3Actor.uid;
      verifiedEmail = v3Actor.email;
      verifiedName = v3Actor.displayName;
    } else {
      const fbActor = await verifyFirebaseIdToken(token);
      if (fbActor) {
        verifiedUid = fbActor.uid;
        verifiedEmail = fbActor.email;
        verifiedName =
          (typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 40) : '') ||
          fbActor.email.split('@')[0] ||
          'חבר chatfxp';
      }
    }

    if (!verifiedUid || !verifiedEmail) {
      res.status(401).json({ ok: false, error: 'אימות החשבון בטלפון פג תוקף. התחבר מחדש ונסה שוב.' });
      return;
    }

    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim().slice(0, 64) : '';
    const pairCode = normalizePairCode(typeof req.body?.code === 'string' ? req.body.code : '');
    const resolvedSid = sessionId || (pairCode ? qrCodeToSessionId.get(pairCode) || '' : '');
    const rec = resolvedSid ? qrLoginStore.get(resolvedSid) : undefined;

    if (!rec || rec.expiresAt <= Date.now()) {
      res.status(404).json({ ok: false, error: 'קוד ה-QR פג תוקף או כבר נוצל. רענן במחשב ונסה שוב.' });
      return;
    }
    if (rec.status === 'approved' || rec.status === 'cancelled') {
      res.status(409).json({ ok: false, error: 'קוד זה כבר נוצל או בוטל.' });
      return;
    }
    if (!pairCode || !timingSafeStringsEqual(rec.pairCode, pairCode)) {
      res.status(400).json({ ok: false, error: 'קוד ההתאמה אינו תואם את הקוד המוצג במחשב.' });
      return;
    }

    const exp = Date.now() + V3_TOKEN_TTL_MS;
    const payload: V3TokenPayload = {
      uid: verifiedUid,
      email: verifiedEmail,
      displayName: verifiedName.slice(0, 40) || 'חבר chatfxp',
      authMethod: 'email_otp',
      jti: crypto.randomBytes(16).toString('hex'),
      exp,
    };
    const desktopToken = signV3Token(payload);

    rec.status = 'approved';
    rec.approvedSession = {
      token: desktopToken,
      expiresAt: new Date(exp).toISOString(),
      user: {
        uid: payload.uid,
        email: payload.email,
        displayName: payload.displayName,
        authMethod: 'email_otp',
      },
    };
    qrLoginStore.set(rec.sessionId, rec);

    res.json({
      ok: true,
      messageHe: 'הכניסה למחשב אושרה בהצלחה! הדפדפן במחשב נכנס כעת אוטומטית.',
    });
  });

  app.post('/api/auth/qr/cancel', (req, res) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim().slice(0, 64) : '';
    const pairCode = normalizePairCode(typeof req.body?.code === 'string' ? req.body.code : '');
    const resolvedSid = sessionId || (pairCode ? qrCodeToSessionId.get(pairCode) || '' : '');
    const rec = resolvedSid ? qrLoginStore.get(resolvedSid) : undefined;
    if (rec && rec.status !== 'approved') {
      rec.status = 'cancelled';
      qrLoginStore.set(rec.sessionId, rec);
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/sso-sync', guards.requireAuth, (req: AuthenticatedRequest, res) => {
    const reqHost = (
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.get('host') || ''
    ).toLowerCase();
    const isRootFamily =
      reqHost === 'chatfxp.com' ||
      reqHost.endsWith('.chatfxp.com') ||
      reqHost.startsWith('chatfxp.com:');
    const isHttps =
      req.secure ||
      (typeof req.headers['x-forwarded-proto'] === 'string' &&
        req.headers['x-forwarded-proto'].includes('https'));

    const uid = req.actor?.uid || '';
    const cookieParts = [
      `cfxp_sso_session=${encodeURIComponent(uid)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      'Max-Age=2592000',
    ];
    if (isRootFamily) cookieParts.push('Domain=.chatfxp.com');
    if (isHttps) cookieParts.push('Secure');

    res.setHeader('Set-Cookie', cookieParts.join('; '));
    res.json({
      ok: true,
      uid,
      role: req.actor?.role || 'user',
      cookieDomain: isRootFamily ? '.chatfxp.com' : reqHost || 'host-only',
    });
  });

  app.post('/api/auth/sso-logout', (req, res) => {
    const reqHost = (
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.get('host') || ''
    ).toLowerCase();
    const isRootFamily =
      reqHost === 'chatfxp.com' ||
      reqHost.endsWith('.chatfxp.com') ||
      reqHost.startsWith('chatfxp.com:');
    const isHttps =
      req.secure ||
      (typeof req.headers['x-forwarded-proto'] === 'string' &&
        req.headers['x-forwarded-proto'].includes('https'));

    const cookieParts = [
      'cfxp_sso_session=',
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      'Max-Age=0',
    ];
    if (isRootFamily) cookieParts.push('Domain=.chatfxp.com');
    if (isHttps) cookieParts.push('Secure');

    res.setHeader('Set-Cookie', cookieParts.join('; '));
    res.json({ ok: true });
  });

  // ============================================================================
  // Server-Side Protected Governance, RBAC, My-Data & Live Security Audit Routes
  // ============================================================================

  app.get('/api/admin/triage-logs', guards.requireAdminOrFounder, (req: AuthenticatedRequest, res) => {
    res.json({
      ok: true,
      actorRole: req.actor?.role,
      scope: 'global_triage',
      message: 'גישה מאומתת לתור תקלות וניהול.',
    });
  });

  app.get('/api/admin/users-directory', guards.requireAdminOrFounder, (req: AuthenticatedRequest, res) => {
    res.json({
      ok: true,
      actorRole: req.actor?.role,
      scope: 'users_directory',
    });
  });

  app.get('/api/admin/affiliate-settings', guards.requireFounder, (req: AuthenticatedRequest, res) => {
    res.json({
      ok: true,
      actorRole: req.actor?.role,
      links: partnerStore.listAll(),
    });
  });

  app.post('/api/admin/partners/sync', guards.requireFounderOrSystem, (req: AuthenticatedRequest, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      slug?: string;
      partnerName?: string;
      destinationUrl?: string;
      trackingId?: string;
      fallbackUrl?: string;
      isPaused?: boolean;
      expiresAtIso?: string;
    };
    const ok = partnerStore.upsert({
      slug: String(body.slug || ''),
      partnerName: String(body.partnerName || ''),
      destinationUrl: String(body.destinationUrl || ''),
      trackingId: String(body.trackingId || ''),
      fallbackUrl: String(body.fallbackUrl || 'https://chatfxp.com/'),
      isPaused: Boolean(body.isPaused),
      expiresAtIso: typeof body.expiresAtIso === 'string' ? body.expiresAtIso : undefined,
    });
    if (!ok) {
      res.status(400).json({ ok: false, error: 'נתוני קישור שותף אינם תקינים.' });
      return;
    }
    res.json({ ok: true, links: partnerStore.listAll() });
  });

  app.post('/api/admin/moderate-post', guards.requireAnyModerator, (req: AuthenticatedRequest, res) => {
    const actor = req.actor!;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      subsite?: string;
      postId?: string;
      action?: string;
    };
    const subsite = typeof body.subsite === 'string' ? body.subsite.trim().toLowerCase() : '';
    if (!subsite || !/^[a-z0-9_-]{2,32}$/.test(subsite)) {
      res.status(400).json({ ok: false, error: 'תת-קהילה לא תקינה.' });
      return;
    }
    if (actor.role === 'sub_admin' && !actor.assignedSubsites.includes(subsite)) {
      res.status(403).json({
        ok: false,
        error: 'אין הרשאת ניהול עבור תת-קהילה זו.',
      });
      return;
    }
    res.json({ ok: true, subsite, action: body.action || 'pin', moderatedByRole: actor.role });
  });

  app.post('/api/admin/roles/self-upgrade', guards.requireAuth, (_req: AuthenticatedRequest, res) => {
    // Self-service privilege escalation is unconditionally forbidden on the server
    res.status(403).json({ ok: false, error: 'שדרוג הרשאות עצמי חסום ברמת השרת.' });
  });

  app.get('/api/my-data/:targetUid', guards.requireAuth, (req: AuthenticatedRequest, res) => {
    const targetUid = String(req.params.targetUid || '').trim();
    if (!req.actor || req.actor.uid !== targetUid) {
      res.status(403).json({ ok: false, error: 'רשומת "הנתונים שלי" זמינה לבעל החשבון בלבד.' });
      return;
    }
    res.json({
      ok: true,
      uid: req.actor.uid,
      email: req.actor.email,
      ownerVerified: true,
    });
  });

  // ── Authenticated User Profile CRUD (AI Studio preview mirror of Cloudflare D1 users table) ──
  const userProfileStore = new Map<
    string,
    {
      id: string;
      full_name: string;
      email: string;
      dob: string;
      username: string;
      alt_nickname: string;
      use_alt_nickname_default: boolean;
      auth_provider: 'google' | 'email_otp';
      avatar_url: string;
      created_at: string;
      updated_at: string;
      is_active: boolean;
    }
  >();

  app.get('/api/users/me', guards.requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.actor) {
      res.status(401).json({ ok: false, error: 'נדרשת התחברות.' });
      return;
    }
    const existing = userProfileStore.get(req.actor.uid) || null;
    res.json({
      ok: true,
      user: existing,
    });
  });

  app.put('/api/users/me', guards.requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.actor) {
      res.status(401).json({ ok: false, error: 'נדרשת התחברות.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const existing = userProfileStore.get(req.actor.uid);
    const now = new Date().toISOString();
    const rawDob = String(body.dob ?? existing?.dob ?? '').trim();
    const dob = /^\d{4}-\d{2}-\d{2}$/.test(rawDob) ? rawDob : existing?.dob || '';
    const record = {
      id: req.actor.uid,
      full_name: String(body.full_name ?? existing?.full_name ?? '').trim().slice(0, 80),
      email: String(req.actor.email || body.email || existing?.email || '')
        .trim()
        .toLowerCase()
        .slice(0, 160),
      dob,
      username: String(body.username ?? existing?.username ?? '').trim().slice(0, 40),
      alt_nickname: String(body.alt_nickname ?? existing?.alt_nickname ?? '').trim().slice(0, 40),
      use_alt_nickname_default:
        typeof body.use_alt_nickname_default === 'boolean'
          ? body.use_alt_nickname_default
          : Boolean(existing?.use_alt_nickname_default),
      auth_provider: (body.auth_provider === 'google' || existing?.auth_provider === 'google'
        ? 'google'
        : 'email_otp') as 'google' | 'email_otp',
      avatar_url: String(body.avatar_url ?? existing?.avatar_url ?? '').trim().slice(0, 500),
      created_at: existing?.created_at || now,
      updated_at: now,
      is_active: true,
    };
    userProfileStore.set(req.actor.uid, record);
    res.json({ ok: true, user: record });
  });

  app.delete('/api/users/me', guards.requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.actor) {
      res.status(401).json({ ok: false, error: 'נדרשת התחברות.' });
      return;
    }
    userProfileStore.delete(req.actor.uid);
    res.json({ ok: true, deleted: true });
  });

  app.post('/api/admin/audit-security', guards.requireFounder, async (req: AuthenticatedRequest, res) => {
    try {
      const token = extractBearerToken(req) || undefined;
      const addrPort = Number(req.socket?.localPort) || PORT;
      const baseUrl = `http://127.0.0.1:${addrPort}`;
      const summary = await runFullSecurityAudit({
        baseUrl,
        founderToken: token,
        rulesPath: path.resolve(__dirname, 'firestore.rules'),
      });
      res.json(summary);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'שגיאה בהרצת בדיקת האבטחה',
      });
    }
  });

  app.get('/api/rss', async (req, res) => {
    try {
      const requestedSource = typeof req.query.source === 'string' ? req.query.source : 'all';
      const requestedTopic = typeof req.query.topic === 'string' ? req.query.topic : 'all';
      const validSources = new Set([
        'all',
        'ynet',
        'calcalist',
        'walla',
        'google',
        'geektime',
        'kan',
        'globes',
        'timeout',
      ]);
      const validTopics = new Set([
        'all',
        'tabloids',
        'music_celebs',
        'economy',
        'invest_tech',
        'unboxing_influencers',
        'parasha_barmitzvah',
      ]);
      const source = validSources.has(requestedSource) ? requestedSource : 'all';
      const topic = validTopics.has(requestedTopic) ? requestedTopic : 'all';

      const [{ items, liveSources, topicCounts, dedupedCount }, parasha] = await Promise.all([
        fetchRssFeeds(),
        getWeeklyParashaInfo(),
      ]);

      const filtered = items.filter((item) => {
        if (source !== 'all' && item.sourceId !== source) return false;
        if (topic !== 'all' && item.topicId !== topic) return false;
        return true;
      });

      res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=300');
      res.json({
        source,
        topic,
        liveSources,
        topicCounts,
        dedupedCount,
        parasha,
        updatedAt: new Date().toISOString(),
        items: filtered,
      });
    } catch {
      const fallbackItems = getCuratedTopicArticles();
      res.status(200).json({
        source: 'all',
        topic: 'all',
        liveSources: [],
        topicCounts: {
          tabloids: 3,
          music_celebs: 3,
          economy: 3,
          invest_tech: 3,
          unboxing_influencers: 3,
          parasha_barmitzvah: 3,
        },
        parasha: await getWeeklyParashaInfo(),
        updatedAt: new Date().toISOString(),
        items: fallbackItems,
      });
    }
  });

  app.get('/api/parasha', async (_req, res) => {
    const parasha = await getWeeklyParashaInfo();
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    res.json(parasha);
  });

  app.get('/api/barmitzvah-calc', async (req, res) => {
    const dob = typeof req.query.dob === 'string' ? req.query.dob.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      res.status(400).json({ error: 'יש להזין תאריך לידה תקין בפורמט YYYY-MM-DD.' });
      return;
    }
    const year = Number(dob.slice(0, 4));
    if (year < 1940 || year > 2035) {
      res.status(400).json({ error: 'השנה שהוזנה מחוץ לטווח הנתמך.' });
      return;
    }
    const afterSunset = req.query.afterSunset === '1' || req.query.afterSunset === 'true';
    const result = await calculateBarMitzvahFromDob(dob, afterSunset);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(result);
  });

  const ipGeoCache = new Map<
    string,
    {
      city: string;
      country: string;
      countryName: string;
      lat: number | null;
      lng: number | null;
      timezone: string;
      expiresAt: number;
    }
  >();

  function mapIsraelCityNameHe(rawCity: string | undefined): string | null {
    if (!rawCity) return null;
    const c = rawCity.toLowerCase();
    if (c.includes('tel aviv') || c.includes('yafo') || c.includes('jaffa') || c.includes('תל אביב')) return 'תל אביב-יפו';
    if (c.includes('jerusalem') || c.includes('ירושלים')) return 'ירושלים';
    if (c.includes('haifa') || c.includes('חיפה')) return 'חיפה';
    if (c.includes('beer') || c.includes('be\'er') || c.includes('באר שבע')) return 'באר שבע';
    if (c.includes('eilat') || c.includes('אילת')) return 'אילת';
    if (c.includes('rishon') || c.includes('ראשון')) return 'ראשון לציון';
    if (c.includes('petah') || c.includes('פתח תקווה')) return 'פתח תקווה';
    if (c.includes('ashdod') || c.includes('אשדוד')) return 'אשדוד';
    if (c.includes('netanya') || c.includes('נתניה')) return 'נתניה';
    if (c.includes('herzliya') || c.includes('הרצליה')) return 'הרצליה';
    if (c.includes('holon') || c.includes('חולון')) return 'חולון';
    if (c.includes('ramat gan') || c.includes('רמת גן')) return 'רמת גן';
    if (c.includes('rehovot') || c.includes('רחובות')) return 'רחובות';
    if (c.includes('bat yam') || c.includes('בת ים')) return 'בת ים';
    if (c.includes('modiin') || c.includes('modi\'in') || c.includes('מודיעין')) return 'מודיעין';
    if (c.includes('kfar saba') || c.includes('כפר סבא')) return 'כפר סבא';
    if (c.includes('raanana') || c.includes('ra\'anana') || c.includes('רעננה')) return 'רעננה';
    if (c.includes('ashkelon') || c.includes('אשקלון')) return 'אשקלון';
    if (c.includes('tiberias') || c.includes('טבריה')) return 'טבריה';
    if (c.includes('nazareth') || c.includes('נצרת')) return 'נצרת';
    return null;
  }

  function formatCountryNameHe(code: string, fallbackName?: string): string {
    const upper = (code || '').toUpperCase();
    if (upper === 'IL') return 'ישראל';
    try {
      const dn = new Intl.DisplayNames(['he-IL'], { type: 'region' });
      const resolved = dn.of(upper);
      if (resolved && resolved !== upper) return resolved;
    } catch {
      // Fallback below
    }
    return fallbackName || upper || 'לא ידוע';
  }

  app.get('/api/network/me', async (req, res) => {
    const cfIp = req.header('cf-connecting-ip');
    const xff = req.header('x-forwarded-for');
    const rawIp = cfIp || (xff ? xff.split(',')[0].trim() : req.ip) || 'לא זוהה';
    const ip = rawIp.replace(/^::ffff:/, '');
    const ua = req.header('user-agent') || '';
    const lang = (req.header('accept-language') || 'he-IL').split(',')[0];
    const host = req.header('x-forwarded-host') || req.header('host') || 'chatfxp.com';

    let country = (
      req.header('cf-ipcountry') ||
      req.header('x-appengine-country') ||
      req.header('x-vercel-ip-country') ||
      ''
    ).toUpperCase();
    let rawCity =
      req.header('cf-ipcity') ||
      req.header('x-appengine-city') ||
      req.header('x-vercel-ip-city') ||
      '';
    let countryName = '';
    let lat: number | null = Number(req.header('cf-iplatitude') || NaN);
    let lng: number | null = Number(req.header('cf-iplongitude') || NaN);
    if (!Number.isFinite(lat)) lat = null;
    if (!Number.isFinite(lng)) lng = null;
    let timezone = '';
    let geoSource: 'edge-header' | 'ip-lookup' | 'fallback' = country ? 'edge-header' : 'fallback';

    // When running behind proxies without geo headers (or local dev), resolve real IP location via keyless ipwho.is
    if (!country || !rawCity) {
      const lookupKey = net.isIP(ip) !== 0 && !isBlockedIp(ip) ? ip : 'self';
      const cached = ipGeoCache.get(lookupKey);
      if (cached && cached.expiresAt > Date.now()) {
        country = cached.country;
        countryName = cached.countryName;
        rawCity = cached.city;
        lat = cached.lat;
        lng = cached.lng;
        timezone = cached.timezone;
        geoSource = 'ip-lookup';
      } else {
        try {
          const endpoint = lookupKey === 'self' ? 'https://ipwho.is/' : `https://ipwho.is/${encodeURIComponent(lookupKey)}`;
          const geoResp = await fetch(endpoint, { signal: AbortSignal.timeout(2500) });
          if (geoResp.ok) {
            const geo = (await geoResp.json()) as {
              success?: boolean;
              country_code?: string;
              country?: string;
              city?: string;
              latitude?: number;
              longitude?: number;
              timezone?: { id?: string };
            };
            if (geo.success && geo.country_code) {
              country = geo.country_code.toUpperCase();
              countryName = geo.country || '';
              rawCity = geo.city || '';
              lat = typeof geo.latitude === 'number' ? geo.latitude : null;
              lng = typeof geo.longitude === 'number' ? geo.longitude : null;
              timezone = geo.timezone?.id || '';
              geoSource = 'ip-lookup';
              ipGeoCache.set(lookupKey, {
                city: rawCity,
                country,
                countryName,
                lat,
                lng,
                timezone,
                expiresAt: Date.now() + 30 * 60 * 1000,
              });
            }
          }
        } catch {
          // Graceful fallback below
        }
      }
    }

    if (!country) country = 'IL';
    const isIsrael = country === 'IL';
    const isRoaming = !isIsrael;
    const countryNameHe = formatCountryNameHe(country, countryName);
    const city = isIsrael
      ? mapIsraelCityNameHe(rawCity) || (rawCity ? decodeURIComponent(rawCity) : 'תל אביב-יפו')
      : rawCity
        ? decodeURIComponent(rawCity)
        : countryNameHe;

    res.json({
      ip,
      ipVersion: net.isIP(ip) === 6 ? 'IPv6' : net.isIP(ip) === 4 ? 'IPv4' : 'Proxy',
      country,
      countryName: countryNameHe,
      city,
      lat,
      lng,
      isIsrael,
      isRoaming,
      timezone: timezone || (isIsrael ? 'Asia/Jerusalem' : 'UTC'),
      geoSource,
      language: lang,
      host,
      protocol: req.protocol === 'https' || req.header('x-forwarded-proto') === 'https' ? 'HTTPS' : 'HTTP',
      ...parseDeviceHeaders(ua),
      checkedAt: new Date().toISOString(),
    });
  });

  app.get('/api/geo/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'קואורדינטות GPS לא תקינות.' });
      return;
    }

    const inIsraelBounds = lat >= 29.45 && lat <= 33.38 && lng >= 34.18 && lng <= 35.92;
    try {
      const geoResp = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&localityLanguage=he`,
        { signal: AbortSignal.timeout(3000) },
      );
      if (geoResp.ok) {
        const data = (await geoResp.json()) as {
          city?: string;
          locality?: string;
          principalSubdivision?: string;
          countryCode?: string;
          countryName?: string;
        };
        const country = (data.countryCode || (inIsraelBounds ? 'IL' : '')).toUpperCase();
        const isIsrael = country === 'IL' || (!country && inIsraelBounds);
        const rawCity = (data.city || data.locality || data.principalSubdivision || '').trim();
        const countryNameHe = formatCountryNameHe(country || (isIsrael ? 'IL' : ''), data.countryName);
        const city = isIsrael
          ? mapIsraelCityNameHe(rawCity) || rawCity || 'תל אביב-יפו'
          : rawCity || countryNameHe;

        res.json({
          ok: true,
          city,
          country: country || (isIsrael ? 'IL' : 'INTL'),
          countryName: countryNameHe,
          lat,
          lng,
          isIsrael,
          isRoaming: !isIsrael,
          source: 'gps',
        });
        return;
      }
    } catch {
      // Fallback below
    }

    res.json({
      ok: true,
      city: inIsraelBounds ? 'ישראל (GPS)' : `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
      country: inIsraelBounds ? 'IL' : 'INTL',
      countryName: inIsraelBounds ? 'ישראל' : 'בחו״ל',
      lat,
      lng,
      isIsrael: inIsraelBounds,
      isRoaming: !inIsraelBounds,
      source: 'gps',
    });
  });

  app.post('/api/security/scan', async (req, res) => {
    const rawTarget = typeof req.body?.target === 'string' ? req.body.target.trim() : '';
    if (!rawTarget || rawTarget.length > 256) {
      res.status(400).json({ error: 'יש להזין דומיין, כתובת URL או IP תקינים.' });
      return;
    }

    const isDirectIp = net.isIP(rawTarget) !== 0;
    let hostname = rawTarget;
    let protocol = 'https:';
    let normalizedUrl = rawTarget;

    if (!isDirectIp) {
      try {
        const candidate = /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`;
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          res.status(400).json({ error: 'נתמכים רק קישורי HTTP ו-HTTPS.' });
          return;
        }
        hostname = parsed.hostname.toLowerCase();
        protocol = parsed.protocol;
        normalizedUrl = parsed.toString();
      } catch {
        res.status(400).json({ error: 'הכתובת אינה תקינה. לדוגמה: chatfxp.com' });
        return;
      }
    }

    if (
      hostname === 'localhost' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      isBlockedIp(hostname)
    ) {
      res.status(400).json({ error: 'לא ניתן לסרוק כתובות פרטיות או מקומיות.' });
      return;
    }

    const findings: { engine: string; status: 'clean' | 'warning' | 'danger'; detail: string }[] = [];
    let resolvedIps: string[] = [];
    let hasMx = false;
    let hasSpf = false;
    let hasDmarc = false;

    if (!isDirectIp) {
      try {
        resolvedIps = await dns.resolve4(hostname);
        if (resolvedIps.some((ip) => isBlockedIp(ip))) {
          res.status(400).json({ error: 'הדומיין מפנה לכתובת פנימית שמורה.' });
          return;
        }
        findings.push({
          engine: 'DNS A-Record',
          status: 'clean',
          detail: `זוהו ${resolvedIps.length} כתובות ציבוריות (${resolvedIps.slice(0, 2).join(', ')})`,
        });
      } catch {
        findings.push({
          engine: 'DNS A-Record',
          status: 'warning',
          detail: 'לא נמצאה רשומת A פעילה לדומיין',
        });
      }

      try {
        const mx = await dns.resolveMx(hostname);
        hasMx = mx.length > 0;
        findings.push({
          engine: 'MX Mail Records',
          status: 'clean',
          detail: hasMx ? `שרת דואר: ${mx[0].exchange}` : 'ללא שרת דואר מוגדר',
        });
      } catch {
        findings.push({
          engine: 'MX Mail Records',
          status: 'clean',
          detail: 'ללא רשומות MX',
        });
      }

      try {
        const txt = await dns.resolveTxt(hostname);
        hasSpf = /v=spf1/i.test(txt.map((r) => r.join('')).join(' '));
        findings.push({
          engine: 'SPF Verification',
          status: hasSpf ? 'clean' : 'warning',
          detail: hasSpf ? 'מדיניות SPF פעילה' : 'לא זוהתה רשומת SPF',
        });
      } catch {
        findings.push({
          engine: 'SPF Verification',
          status: 'warning',
          detail: 'רשומת TXT לא זמינה',
        });
      }

      try {
        const dmarc = await dns.resolveTxt(`_dmarc.${hostname}`);
        hasDmarc = dmarc.some((r) => /v=DMARC1/i.test(r.join('')));
        findings.push({
          engine: 'DMARC Policy',
          status: hasDmarc ? 'clean' : 'warning',
          detail: hasDmarc ? 'הגנת DMARC פעילה' : 'אין רשומת DMARC',
        });
      } catch {
        findings.push({
          engine: 'DMARC Policy',
          status: 'warning',
          detail: 'אין רשומת DMARC',
        });
      }
    } else {
      resolvedIps = [hostname];
      try {
        const hosts = await dns.reverse(hostname);
        findings.push({
          engine: 'Reverse PTR',
          status: 'clean',
          detail: hosts.length > 0 ? `מארח: ${hosts[0]}` : 'ללא PTR',
        });
      } catch {
        findings.push({
          engine: 'Reverse PTR',
          status: 'warning',
          detail: 'לא נמצאה רשומת PTR',
        });
      }
    }

    const riskyTlds = ['.zip', '.mov', '.tk', '.ml', '.ga', '.cf', '.gq'];
    const isRiskyTld = riskyTlds.some((tld) => hostname.endsWith(tld));
    const hasPunycode = hostname.includes('xn--');
    const manyHyphens = (hostname.match(/-/g) || []).length >= 4;

    findings.push({
      engine: 'HTTPS Transport',
      status: protocol === 'http:' ? 'warning' : 'clean',
      detail: protocol === 'http:' ? 'חיבור לא מוצפן (HTTP)' : 'חיבור מוצפן (HTTPS)',
    });

    findings.push({
      engine: 'Domain Structure Heuristic',
      status: hasPunycode || isRiskyTld ? 'danger' : manyHyphens ? 'warning' : 'clean',
      detail: hasPunycode
        ? 'זוהה Punycode — חשד להתחזות'
        : isRiskyTld
          ? 'סיומת דומיין בסיכון מוגבר'
          : manyHyphens
            ? 'ריבוי מקפים חשוד בדומיין'
            : 'מבנה דומיין תקין',
    });

    let virusTotalSummary: { malicious: number; suspicious: number; harmless: number; undetected: number } | null = null;
    const vtKey = process.env.VIRUSTOTAL_API_KEY?.trim();

    if (vtKey && !isDirectIp) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const vtRes = await fetch(
            `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(hostname)}`,
            { signal: controller.signal, headers: { 'x-apikey': vtKey } },
          );
          if (vtRes.ok) {
            const payload = (await vtRes.json()) as {
              data?: { attributes?: { last_analysis_stats?: { malicious: number; suspicious: number; harmless: number; undetected: number } } };
            };
            const stats = payload?.data?.attributes?.last_analysis_stats;
            if (stats) {
              virusTotalSummary = stats;
              findings.push({
                engine: 'VirusTotal API v3',
                status: stats.malicious > 0 ? 'danger' : stats.suspicious > 0 ? 'warning' : 'clean',
                detail: `${stats.harmless} תקינים, ${stats.suspicious} חשודים, ${stats.malicious} זדוניים`,
              });
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // Optional external check skipped on network error
      }
    }

    const dangers = findings.filter((f) => f.status === 'danger').length;
    const warnings = findings.filter((f) => f.status === 'warning').length;
    const overallStatus = dangers > 0 ? 'danger' : warnings >= 2 ? 'warning' : 'clean';

    res.json({
      target: rawTarget,
      normalizedUrl,
      hostname,
      isDirectIp,
      resolvedIps,
      hasMx,
      hasSpf,
      hasDmarc,
      overallStatus,
      virusTotalConnected: Boolean(virusTotalSummary),
      virusTotalSummary,
      findings,
      scannedAt: new Date().toISOString(),
    });
  });

  app.get('/api/israel-pulse', async (req, res) => {
    const rawLat = Number(req.query.lat);
    const rawLng = Number(req.query.lng);
    const hasValidGlobal =
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLng) &&
      rawLat >= -90 &&
      rawLat <= 90 &&
      rawLng >= -180 &&
      rawLng <= 180;
    const weatherLat = hasValidGlobal ? rawLat : 32.0853;
    const weatherLng = hasValidGlobal ? rawLng : 34.7818;
    const inIsrael = weatherLat >= 28 && weatherLat <= 34.5 && weatherLng >= 33 && weatherLng <= 36.5;
    const radarLat = inIsrael ? weatherLat : 32.0853;
    const radarLng = inIsrael ? weatherLng : 34.7818;
    const city =
      typeof req.query.city === 'string' && req.query.city.trim().length > 0
        ? req.query.city.trim().slice(0, 60)
        : 'תל אביב-יפו';

    const rawDestLat = Number(req.query.destLat);
    const rawDestLng = Number(req.query.destLng);
    const hasValidDest =
      Number.isFinite(rawDestLat) &&
      Number.isFinite(rawDestLng) &&
      rawDestLat >= -90 &&
      rawDestLat <= 90 &&
      rawDestLng >= -180 &&
      rawDestLng <= 180;
    const destLat = hasValidDest ? rawDestLat : 13.7563;
    const destLng = hasValidDest ? rawDestLng : 100.5018;

    const [weather, destWeather, forex, nextHoliday, flightRes, tlvBoard] = await Promise.all([
      getLiveWeather(weatherLat, weatherLng),
      getLiveWeather(destLat, destLng),
      getLiveForex(),
      getNextJewishHoliday(),
      getNearbyFlights(radarLat, radarLng),
      getBenGurionBoard(),
    ]);

    const vessels = getNearbyVessels(radarLat, radarLng);
    const events = getNearbyEvents(radarLat, radarLng);
    const lat = weatherLat;
    const lng = weatherLng;
    const { dayOfWeekHe, gregorianDateHe } = formatGregorianDateNow();
    const updatedMonthHe = new Intl.DateTimeFormat('he-IL', {
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    }).format(new Date());

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    res.json({
      city,
      lat,
      lng,
      dayOfWeekHe,
      gregorianDateHe,
      hebrewDateHe: formatHebrewDateNow(),
      nextHoliday,
      weather,
      destWeather,
      bangkokWeather: destWeather,
      economy: {
        usdIls: forex.usdIls,
        eurIls: forex.eurIls,
        gbpIls: forex.gbpIls,
        gas95Ils: 7.21,
        gasFullServiceExtraIls: 0.24,
        vatRatePct: 18,
        forexLive: forex.live,
        updatedMonthHe,
      },
      flights: flightRes.flights,
      flightsLive: flightRes.live,
      tlvBoard,
      vessels,
      events,
      updatedAt: new Date().toISOString(),
    });
  });

  app.get('/api/markets/trending', async (_req, res) => {
    const payload = await getTrendingMarkets();
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    res.json(payload);
  });

  // ================= LIVE GEEK TRACKERS: ROCKET LAUNCHES (LL2 CACHED) + EV + GAMING =================
  interface GeekRocketLaunchItem {
    id: string;
    name: string;
    provider: string;
    rocket: string;
    pad: string;
    location: string;
    net: string;
    statusHe: string;
    missionSummary: string;
    imageUrl: string;
    webcastUrl: string;
  }

  let cachedRocketLaunches: { fetchedAt: number; live: boolean; items: GeekRocketLaunchItem[] } | null = null;
  const ROCKET_CACHE_TTL_MS = 15 * 60 * 1000;

  const FALLBACK_ROCKET_LAUNCHES: GeekRocketLaunchItem[] = [
    {
      id: 'fallback-falcon9-starlink',
      name: 'Falcon 9 Block 5 · Starlink Group',
      provider: 'SpaceX',
      rocket: 'Falcon 9',
      pad: 'SLC-40',
      location: 'קייפ קנוורל, פלורידה',
      net: new Date(Date.now() + 14 * 3600 * 1000).toISOString(),
      statusHe: 'מתוכנן לשיגור',
      missionSummary: 'הצבת מקבץ לווייני תקשורת Starlink במסלול לווייני נמוך (LEO) עם נחיתת שלב ראשון על אסדת ים.',
      imageUrl: '',
      webcastUrl: 'https://www.youtube.com/@SpaceX/streams',
    },
    {
      id: 'fallback-starship-flight',
      name: 'Starship · Orbital Flight Test',
      provider: 'SpaceX',
      rocket: 'Starship / Super Heavy',
      pad: 'Starbase OLP-A',
      location: 'בוקה צ׳יקה, טקסס',
      net: new Date(Date.now() + 52 * 3600 * 1000).toISOString(),
      statusHe: 'חלון שיגור פתוח',
      missionSummary: 'טיסת ניסוי מסלולית מלאה לבחינת תפיסת בוסטר Super Heavy וחזרה מבוקרת מהאטמוספרה.',
      imageUrl: '',
      webcastUrl: 'https://www.youtube.com/@NASASpaceflight/streams',
    },
    {
      id: 'fallback-electron-rl',
      name: 'Electron · Asia-Pacific Earth Observation',
      provider: 'Rocket Lab',
      rocket: 'Electron',
      pad: 'LC-1B',
      location: 'מאאהיה, ניו זילנד',
      net: new Date(Date.now() + 94 * 3600 * 1000).toISOString(),
      statusHe: 'הכנות על כן השיגור',
      missionSummary: 'שיגור ייעודי ללווייני חישה מרחוק וניטור ימי לאזור אסיה-פסיפיק ומפרץ תאילנד.',
      imageUrl: '',
      webcastUrl: 'https://www.youtube.com/@RocketLabNZ/streams',
    },
  ];

  async function fetchUpcomingRocketLaunches(): Promise<{ live: boolean; items: GeekRocketLaunchItem[] }> {
    const now = Date.now();
    if (cachedRocketLaunches && now - cachedRocketLaunches.fetchedAt < ROCKET_CACHE_TTL_MS) {
      return { live: cachedRocketLaunches.live, items: cachedRocketLaunches.items };
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch('https://ll.thespacedevs.com/2.2.0/launches/upcoming/?limit=8&mode=list', {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'chatfxp-thailand-portal/1.0' },
      });
      clearTimeout(timeout);
      if (!resp.ok) throw new Error(`LL2 status ${resp.status}`);
      const json = (await resp.json()) as {
        results?: Array<{
          id?: string;
          name?: string;
          net?: string;
          status?: { abbrev?: string; name?: string };
          lsp_name?: string;
          pad?: string;
          location?: string;
          image?: string;
        }>;
      };
      const results = Array.isArray(json.results) ? json.results : [];
      if (results.length === 0) throw new Error('Empty LL2 results');

      const items: GeekRocketLaunchItem[] = results.slice(0, 8).map((r, idx) => {
        const rawName = String(r.name || 'שיגור חלל קרוב');
        const [rocketPart] = rawName.split('|');
        const abbrev = String(r.status?.abbrev || 'TBD');
        const statusHe =
          abbrev === 'Go'
            ? 'מאושר לשיגור (Go)'
            : abbrev === 'TBC'
              ? 'לאישור סופי'
              : 'מתוכנן';
        return {
          id: String(r.id || `ll2-${idx}`),
          name: rawName,
          provider: String(r.lsp_name || 'סוכנות חלל'),
          rocket: (rocketPart || rawName).trim(),
          pad: String(r.pad || 'כן שיגור'),
          location: String(r.location || 'אתר שיגור בינלאומי'),
          net: String(r.net || new Date(Date.now() + 24 * 3600 * 1000).toISOString()),
          statusHe,
          missionSummary: `שיגור רשמי מתוך Launch Library 2 · ${String(r.lsp_name || '')} · ${String(r.location || '')}`,
          imageUrl: typeof r.image === 'string' && r.image.startsWith('https://') ? r.image : '',
          webcastUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(rawName + ' live launch')}`,
        };
      });

      cachedRocketLaunches = { fetchedAt: now, live: true, items };
      return { live: true, items };
    } catch {
      cachedRocketLaunches = {
        fetchedAt: now - (ROCKET_CACHE_TTL_MS - 3 * 60 * 1000),
        live: false,
        items: FALLBACK_ROCKET_LAUNCHES,
      };
      return { live: false, items: FALLBACK_ROCKET_LAUNCHES };
    }
  }

  app.get('/api/geek-live', async (_req, res) => {
    const rockets = await fetchUpcomingRocketLaunches();
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    res.json({
      rocketsLive: rockets.live,
      launches: rockets.items,
      updatedAt: new Date().toISOString(),
    });
  });

  // ================= SELF-WIRED ANIMATED GIF ENGINE & CLOUDFLARE WORKERS AI =================

  type SelfWiredGifTheme = 'fire' | 'neon' | 'army' | 'pride' | 'pink' | 'ocean' | 'gold' | 'cyber';

  const GIF_CARD_THEMES: Record<
    SelfWiredGifTheme,
    { c1: string; c2: string; c3: string; accent: string; badge: string }
  > = {
    fire: { c1: '#F97316', c2: '#EF4444', c3: '#F59E0B', accent: '#FEF08A', badge: '🔥 HOT' },
    neon: { c1: '#7C3AED', c2: '#DB2777', c3: '#2563EB', accent: '#F5D0FE', badge: '🪩 VIBE' },
    army: { c1: '#14532D', c2: '#15803D', c3: '#4D7C0F', accent: '#BBF7D0', badge: '🪖 IDF' },
    pride: { c1: '#E40303', c2: '#FF8C00', c3: '#732982', accent: '#FEF9C3', badge: '🏳️‍🌈 PRIDE' },
    pink: { c1: '#EC4899', c2: '#F43F5E', c3: '#D946EF', accent: '#FCE7F3', badge: '💖 SLAY' },
    ocean: { c1: '#0284C7', c2: '#0D9488', c3: '#2563EB', accent: '#CCFBF1', badge: '🏝️ CHILL' },
    gold: { c1: '#D97706', c2: '#CA8A04', c3: '#EA580C', accent: '#FEF3C7', badge: '😂 LOL' },
    cyber: { c1: '#0F172A', c2: '#1D4ED8', c3: '#06B6D4', accent: '#A5F3FC', badge: '⚡ AI' },
  };

  interface SelfWiredReactionPreset {
    id: string;
    title: string;
    caption: string;
    emoji: string;
    theme: SelfWiredGifTheme;
    keywords: string[];
  }

  const SELF_WIRED_GIF_CATALOG: readonly SelfWiredReactionPreset[] = [
    { id: 'sw-lol-floor', title: 'מת מצחוק', caption: 'נשפכתי על הרצפה עכשיו', emoji: '🤣', theme: 'gold', keywords: ['צחוק', 'מצחיק', 'פיפי', 'בדיחה', 'lol', 'haha', 'lmao', 'funny', 'laugh'] },
    { id: 'sw-skull-bro', title: 'אחי אני מת', caption: 'אין מצב שזה אמיתי', emoji: '💀', theme: 'cyber', keywords: ['אחי', 'מת', 'שלד', 'צחוק', 'bro', 'bruh', 'dead', 'skull'] },
    { id: 'sw-ad-matai', title: 'עד מתי?!', caption: 'סופר ימים לשחרור', emoji: '🪖', theme: 'army', keywords: ['צבא', 'עד מתי', 'פזם', 'חייל', 'טירונות', 'גיוס', 'שחרור', 'army', 'idf'] },
    { id: 'sw-shabbat-out', title: 'יצאתי שבת!', caption: 'עולה על הקו הביתה', emoji: '🚌', theme: 'ocean', keywords: ['שבת', 'חמשוש', 'יציאות', 'צבא', 'הביתה', 'שישי', 'weekend'] },
    { id: 'sw-bagrut-melt', title: 'המוח נמס', caption: 'בגרות 5 יח״ל הצילו', emoji: '📚', theme: 'cyber', keywords: ['בגרות', 'תיכון', 'לימודים', 'מתמטיקה', 'מבחן', 'שיעורים', 'school', 'exam'] },
    { id: 'sw-popcorn-tea', title: 'מביא פופקורן', caption: 'תמשיכו, אני רק קורא', emoji: '🍿', theme: 'fire', keywords: ['פופקורן', 'דרמה', 'ריב', 'רכילות', 'popcorn', 'drama', 'tea'] },
    { id: 'sw-cap-sus', title: 'קאפ מוחלט', caption: 'אל תמכור לי סיפורים', emoji: '🧢', theme: 'ocean', keywords: ['קאפ', 'שקר', 'חשוד', 'cap', 'sus', 'fake', 'lie'] },
    { id: 'sw-fire-hype', title: 'אשששש!', caption: 'רמה אחרת לגמרי', emoji: '🔥', theme: 'fire', keywords: ['אש', 'מטורף', 'פצצה', 'fire', 'lit', 'hype', 'wow'] },
    { id: 'sw-mind-boom', title: 'המוח התפוצץ', caption: 'לא ראיתי את זה בא', emoji: '🤯', theme: 'neon', keywords: ['הלם', 'שוק', 'וואו', 'אמאלה', 'omg', 'wtf', 'shock'] },
    { id: 'sw-thailand-fly', title: 'טסים לתאילנד', caption: 'פול מון בקופנגן עכשיו', emoji: '🏝️', theme: 'ocean', keywords: ['תאילנד', 'טיול', 'חול', 'קופנגן', 'חופשה', 'thailand', 'travel', 'party'] },
    { id: 'sw-club-dj', title: 'קורעים ת׳רחבה', caption: 'מוצ״ש אש במועדון', emoji: '🪩', theme: 'neon', keywords: ['מועדון', 'מסיבה', 'לילה', 'ריקוד', 'club', 'party', 'dj', 'nightlife'] },
    { id: 'sw-slay-queen', title: 'מלכה אמיתית', caption: 'סטייל 10 מתוך 10', emoji: '👑', theme: 'pink', keywords: ['מלכה', 'בנות', 'סטייל', 'מהממת', 'slay', 'queen', 'girls', 'pink'] },
    { id: 'sw-pride-love', title: 'גאווה ואהבה', caption: 'אהבה תמיד מנצחת', emoji: '🏳️‍🌈', theme: 'pride', keywords: ['גאווה', 'אהבה', 'קשת', 'pride', 'rainbow', 'love', 'lgbt'] },
    { id: 'sw-gg-clutch', title: 'GG WP קלאץ׳!', caption: 'ניצחון נקי בסיבוב האחרון', emoji: '🎮', theme: 'cyber', keywords: ['גיימינג', 'ניצחון', 'מחשב', 'קלאץ', 'gg', 'gamer', 'win'] },
    { id: 'sw-clown-fail', title: 'רגע של ליצן', caption: 'כשהאמנתי להבטחה הזו', emoji: '🤡', theme: 'fire', keywords: ['ליצן', 'פאדיחה', 'אופס', 'clown', 'fail', 'oops'] },
    { id: 'sw-salute-king', title: 'מצדיע לך!', caption: 'תגובה של אלופים', emoji: '🫡', theme: 'army', keywords: ['כבוד', 'אלוף', 'מלך', 'תודה', 'respect', 'salute', 'king'] },
    { id: 'sw-money-payday', title: 'נכנסה משכורת!', caption: 'שופינג היום בערב', emoji: '💸', theme: 'gold', keywords: ['כסף', 'משכורת', 'עבודה', 'דרושים', 'money', 'cash', 'job'] },
    { id: 'sw-cat-vibe', title: 'וייב של חתול', caption: 'מזיז ת׳ראש בקצב', emoji: '🐱', theme: 'pink', keywords: ['חתול', 'חמוד', 'מוזיקה', 'ריקוד', 'cat', 'vibe', 'cute', 'dance'] },
  ];

  function buildSelfWiredCardUrl(params: {
    title: string;
    caption: string;
    emoji: string;
    theme: SelfWiredGifTheme;
    tag?: string;
  }): string {
    const qs = new URLSearchParams({
      t: params.title.slice(0, 32),
      c: params.caption.slice(0, 48),
      e: params.emoji.slice(0, 8),
      th: params.theme,
    });
    if (params.tag) qs.set('tag', params.tag.slice(0, 16));
    return `/api/gifs/card?${qs.toString()}`;
  }

  async function validateCloudflareWorkerOrigin(rawUrl: string): Promise<URL | null> {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
        return null;
      }
      if (net.isIP(host)) {
        return isBlockedIp(host) ? null : parsed;
      }
      try {
        const resolved = await dns.lookup(host, { all: true });
        if (resolved.some((r) => isBlockedIp(r.address))) return null;
      } catch {
        // DNS may be restricted in sandbox; still reject obvious private literals above
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function sanitizeCfModel(raw?: string): string {
    const candidate = (raw || '').trim();
    if (/^@[a-z0-9_-]+\/[a-z0-9._/-]{2,90}$/i.test(candidate)) {
      return candidate;
    }
    return '@cf/meta/llama-3.1-8b-instruct';
  }

  function buildLocalAiReaction(prompt: string): {
    title: string;
    caption: string;
    emoji: string;
    theme: SelfWiredGifTheme;
  } {
    const clean = prompt.trim();
    const lower = clean.toLowerCase();
    if (/צבא|שבת|טירונות|פזם|גיוס|בסיס|army|idf/.test(lower)) {
      return {
        title: clean ? clean.slice(0, 26) : 'עד מתי נוב׳?!',
        caption: 'תוציאו אותי הביתה כבר',
        emoji: '🪖',
        theme: 'army',
      };
    }
    if (/בגרות|מורה|שיעור|מבחן|תיכון|בי"ס|school|exam/.test(lower)) {
      return {
        title: clean ? clean.slice(0, 26) : 'למה יש בגרות?!',
        caption: 'שולח תפילה ל-56 עובר',
        emoji: '📚',
        theme: 'cyber',
      };
    }
    if (/מסיבה|מועדון|תאילנד|טיול|חול|dj|club|party/.test(lower)) {
      return {
        title: clean ? clean.slice(0, 26) : 'יאללה לרחבה!',
        caption: 'הלילה הזה לא נגמר',
        emoji: '🪩',
        theme: 'neon',
      };
    }
    if (/אהבה|גאווה|לב|בנות|מלכה|love|pride|girl/.test(lower)) {
      return {
        title: clean ? clean.slice(0, 26) : 'וייב של מלכים',
        caption: 'אהבה ואנרגיות טובות בלבד',
        emoji: '✨',
        theme: 'pink',
      };
    }
    return {
      title: clean ? clean.slice(0, 26) : 'תגובה מהירה!',
      caption: 'נוצר מיידית במנוע chatfxp',
      emoji: '⚡',
      theme: 'fire',
    };
  }

  // Self-wired animated SVG reaction GIF card (zero external API keys, sandboxed image/svg+xml)
  app.get('/api/gifs/card', (req, res) => {
    const rawTitle = typeof req.query.t === 'string' ? req.query.t.trim().slice(0, 32) : 'chatfxp GIF';
    const rawCaption = typeof req.query.c === 'string' ? req.query.c.trim().slice(0, 48) : 'תגובה חיה מהקהילה';
    const rawEmoji = typeof req.query.e === 'string' ? req.query.e.trim().slice(0, 8) : '🔥';
    const rawTheme = typeof req.query.th === 'string' ? req.query.th.trim() : 'fire';
    const rawTag = typeof req.query.tag === 'string' ? req.query.tag.trim().slice(0, 16) : '';

    const themeKey: SelfWiredGifTheme =
      rawTheme in GIF_CARD_THEMES ? (rawTheme as SelfWiredGifTheme) : 'fire';
    const palette = GIF_CARD_THEMES[themeKey];

    const safeTitle = escapeXml(rawTitle || 'chatfxp GIF');
    const safeCaption = escapeXml(rawCaption || 'תגובה מהירה');
    const safeEmoji = escapeXml(rawEmoji || '🔥');
    const safeBadge = escapeXml(rawTag || palette.badge);

    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" role="img">',
      '<defs>',
      '  <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">',
      `    <stop offset="0%" stop-color="${palette.c1}"/>`,
      `    <stop offset="52%" stop-color="${palette.c2}"/>`,
      `    <stop offset="100%" stop-color="${palette.c3}"/>`,
      '  </linearGradient>',
      '  <style>',
      '    @keyframes bob { 0%,100% { transform: translateY(0px) rotate(-4deg) scale(1); } 50% { transform: translateY(-9px) rotate(5deg) scale(1.09); } }',
      '    @keyframes shimmer { 0% { transform: translateX(-140px); opacity: 0; } 45% { opacity: 0.22; } 100% { transform: translateX(360px); opacity: 0; } }',
      '    @keyframes popText { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }',
      '    @keyframes pulseDot { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }',
      '    .em { animation: bob 1.55s ease-in-out infinite; transform-origin: 258px 92px; }',
      '    .shine { animation: shimmer 2.8s ease-in-out infinite; }',
      '    .title { animation: popText 2.2s ease-in-out infinite; transform-origin: 185px 78px; }',
      '    .spark { animation: pulseDot 1.4s ease-in-out infinite; }',
      '  </style>',
      '</defs>',
      '<rect width="320" height="180" rx="18" fill="url(#bg)"/>',
      '<circle cx="48" cy="36" r="56" fill="#FFFFFF" fill-opacity="0.09"/>',
      '<circle cx="282" cy="148" r="68" fill="#000000" fill-opacity="0.14"/>',
      '<rect class="shine" x="0" y="-20" width="76" height="220" transform="skewX(-22)" fill="#FFFFFF"/>',
      '<rect x="14" y="14" width="84" height="24" rx="8" fill="#000000" fill-opacity="0.32"/>',
      `<text x="56" y="30" text-anchor="middle" fill="${palette.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700">${safeBadge}</text>`,
      '<rect x="256" y="14" width="50" height="22" rx="7" fill="#FFFFFF" fill-opacity="0.22"/>',
      '<text x="281" y="29" text-anchor="middle" fill="#FFFFFF" font-family="monospace" font-size="11" font-weight="800">GIF</text>',
      `<text class="em" x="258" y="106" text-anchor="middle" font-size="56">${safeEmoji}</text>`,
      `<text class="spark" x="218" y="64" font-size="16" fill="${palette.accent}">✦</text>`,
      `<text class="title" x="202" y="88" text-anchor="end" direction="rtl" fill="#FFFFFF" font-family="system-ui, -apple-system, Heebo, sans-serif" font-size="24" font-weight="800">${safeTitle}</text>`,
      `<text x="202" y="118" text-anchor="end" direction="rtl" fill="${palette.accent}" font-family="system-ui, -apple-system, Heebo, sans-serif" font-size="14" font-weight="600">${safeCaption}</text>`,
      '<text x="16" y="164" fill="#FFFFFF" fill-opacity="0.72" font-family="monospace" font-size="10">chatfxp.com · self-wired</text>',
      '</svg>',
    ].join('');

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  app.get('/api/gifs', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const rawLimit = Number(req.query.limit);
    const limitCount = Number.isFinite(rawLimit) ? Math.min(24, Math.max(4, Math.floor(rawLimit))) : 12;

    const workerUrlEnv = process.env.CLOUDFLARE_AI_WORKER_URL?.trim();
    const workerSecret = process.env.CLOUDFLARE_WORKER_SECRET?.trim();
    const klipyKey = process.env.KLIPY_API_KEY?.trim();

    const allowedExternalGifHosts = new Set([
      'static.klipy.com',
      'media.klipy.com',
      'cdn.klipy.com',
      'media.giphy.com',
      'i.giphy.com',
      'upload.wikimedia.org',
    ]);

    // Tier 1: User's linked Cloudflare Worker /gifs edge proxy (only when worker exposes JSON API)
    if (workerUrlEnv) {
      const workerOrigin = await validateCloudflareWorkerOrigin(workerUrlEnv);
      if (workerOrigin && (await probeWorkerJsonApiCached(workerOrigin))) {
        allowedExternalGifHosts.add(workerOrigin.hostname.toLowerCase());
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          try {
            const target = new URL('/gifs', workerOrigin);
            if (rawQ) target.searchParams.set('q', rawQ);
            target.searchParams.set('limit', String(limitCount));
            const headers: Record<string, string> = { Accept: 'application/json' };
            if (workerSecret) headers.Authorization = `Bearer ${workerSecret}`;

            const cfRes = await fetch(target.toString(), { signal: controller.signal, headers });
            const ct = (cfRes.headers.get('content-type') || '').toLowerCase();
            if (cfRes.ok && ct.includes('application/json')) {
              const payload = (await cfRes.json()) as {
                items?: { id?: string; title?: string; previewUrl?: string; gifUrl?: string }[];
                data?: {
                  data?: {
                    id?: string | number;
                    title?: string;
                    file?: { sm?: { gif?: { url?: string } }; md?: { gif?: { url?: string } } };
                  }[];
                };
              };
              const rawItems = Array.isArray(payload.items)
                ? payload.items
                : (payload.data?.data || []).map((k) => ({
                    id: `cf-klipy-${String(k.id || '')}`,
                    title: k.title || rawQ || 'GIF',
                    previewUrl: k.file?.sm?.gif?.url || k.file?.md?.gif?.url || '',
                    gifUrl: k.file?.md?.gif?.url || k.file?.sm?.gif?.url || '',
                  }));

              const safeItems = rawItems
                .map((item) => {
                  const preview = String(item.previewUrl || item.gifUrl || '');
                  const full = String(item.gifUrl || preview);
                  try {
                    const p = new URL(preview);
                    const f = new URL(full);
                    if (
                      p.protocol !== 'https:' ||
                      f.protocol !== 'https:' ||
                      !allowedExternalGifHosts.has(p.hostname.toLowerCase()) ||
                      !allowedExternalGifHosts.has(f.hostname.toLowerCase())
                    ) {
                      return null;
                    }
                    return {
                      id: `cf-${String(item.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || Math.random().toString(36).slice(2, 8)}`,
                      title: String(item.title || rawQ || 'Cloudflare Worker GIF').slice(0, 80),
                      previewUrl: preview,
                      gifUrl: full,
                      source: 'cloudflare-worker' as const,
                    };
                  } catch {
                    return null;
                  }
                })
                .filter((x): x is NonNullable<typeof x> => x !== null)
                .slice(0, limitCount);

              if (safeItems.length > 0) {
                res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
                res.json({ provider: 'cloudflare-worker', live: true, query: rawQ, items: safeItems });
                return;
              }
            }
          } finally {
            clearTimeout(timer);
          }
        } catch {
          // Fall through cleanly to KLIPY or Self-Wired engine
        }
      }
    }

    // Tier 2: Optional KLIPY API (free Tenor replacement) when KLIPY_API_KEY is set
    if (klipyKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        try {
          const base = `https://api.klipy.com/api/v1/${encodeURIComponent(klipyKey)}/gifs`;
          const params = new URLSearchParams({
            per_page: String(limitCount),
            locale: 'he',
            customer_id: 'chatfxp_il',
          });
          if (rawQ) params.set('q', rawQ);
          const endpoint = `${base}/${rawQ ? 'search' : 'trending'}?${params.toString()}`;

          const klipyRes = await fetch(endpoint, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
          if (klipyRes.ok) {
            const payload = (await klipyRes.json()) as {
              data?: {
                data?: {
                  id?: string | number;
                  title?: string;
                  file?: {
                    sm?: { gif?: { url?: string }; webp?: { url?: string } };
                    md?: { gif?: { url?: string }; webp?: { url?: string } };
                  };
                }[];
              };
            };
            const items = (payload.data?.data || [])
              .map((item) => {
                const preview =
                  item.file?.sm?.webp?.url ||
                  item.file?.sm?.gif?.url ||
                  item.file?.md?.gif?.url ||
                  '';
                const full = item.file?.md?.gif?.url || item.file?.sm?.gif?.url || preview;
                try {
                  const p = new URL(preview);
                  const f = new URL(full);
                  if (
                    p.protocol !== 'https:' ||
                    f.protocol !== 'https:' ||
                    !allowedExternalGifHosts.has(p.hostname.toLowerCase()) ||
                    !allowedExternalGifHosts.has(f.hostname.toLowerCase())
                  ) {
                    return null;
                  }
                  return {
                    id: `klipy-${String(item.id || '').replace(/[^a-zA-Z0-9_-]/g, '')}`,
                    title: String(item.title || rawQ || 'KLIPY GIF').slice(0, 80),
                    previewUrl: preview,
                    gifUrl: full,
                    source: 'klipy' as const,
                  };
                } catch {
                  return null;
                }
              })
              .filter((x): x is NonNullable<typeof x> => x !== null)
              .slice(0, limitCount);

            if (items.length > 0) {
              res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
              res.json({ provider: 'klipy', live: true, query: rawQ, items });
              return;
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // Fall through cleanly to Self-Wired engine
      }
    }

    // Tier 3 (Default — Zero API Key): Self-Wired Animated Reaction GIF Engine
    const normQ = rawQ.toLowerCase();
    const matched = normQ
      ? SELF_WIRED_GIF_CATALOG.filter((item) => {
          const hay = `${item.title} ${item.caption} ${item.keywords.join(' ')}`.toLowerCase();
          return hay.includes(normQ);
        })
      : [...SELF_WIRED_GIF_CATALOG];

    const selfWiredItems = matched.slice(0, limitCount).map((item) => {
      const cardUrl = buildSelfWiredCardUrl({
        title: item.title,
        caption: item.caption,
        emoji: item.emoji,
        theme: item.theme,
      });
      return {
        id: item.id,
        title: `${item.title} — ${item.caption}`,
        previewUrl: cardUrl,
        gifUrl: cardUrl,
        source: 'self-wired' as const,
      };
    });

    // If user typed a custom phrase, synthesize 3 instant animated variations on the fly!
    if (rawQ) {
      const variants: { caption: string; emoji: string; theme: SelfWiredGifTheme; tag: string }[] = [
        { caption: 'תגובה חיה מהצ׳אט', emoji: '🔥', theme: 'fire', tag: 'LIVE GIF' },
        { caption: 'אין מצב שזה קרה 😂', emoji: '🤣', theme: 'gold', tag: 'MEME' },
        { caption: 'שולח את זה לכולם', emoji: '⚡', theme: 'neon', tag: 'CUSTOM' },
      ];
      const generated = variants.map((v, idx) => {
        const cardUrl = buildSelfWiredCardUrl({
          title: rawQ,
          caption: v.caption,
          emoji: v.emoji,
          theme: v.theme,
          tag: v.tag,
        });
        return {
          id: `sw-custom-${idx}-${Buffer.from(rawQ).toString('hex').slice(0, 10)}`,
          title: `${rawQ} (${v.caption})`,
          previewUrl: cardUrl,
          gifUrl: cardUrl,
          source: 'self-wired' as const,
        };
      });
      selfWiredItems.unshift(...generated);
    }

    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({
      provider: 'self-wired',
      live: true,
      query: rawQ,
      items: selfWiredItems.slice(0, limitCount),
    });
  });

  let cachedCfTokenCheck: { expiresAt: number; tokenVerified: boolean; tokenStatus: string | null } | null = null;
  let cachedWorkerJsonProbe: { origin: string; expiresAt: number; supportsJsonApi: boolean } | null = null;

  async function verifyCloudflareTokenCached(
    apiToken: string,
    accountId: string,
  ): Promise<{ tokenVerified: boolean; tokenStatus: string | null }> {
    if (!apiToken) return { tokenVerified: false, tokenStatus: null };
    const now = Date.now();
    if (cachedCfTokenCheck && cachedCfTokenCheck.expiresAt > now) {
      return { tokenVerified: cachedCfTokenCheck.tokenVerified, tokenStatus: cachedCfTokenCheck.tokenStatus };
    }
    const verifyEndpoints = [
      ...(accountId && /^[a-z0-9]{16,64}$/i.test(accountId)
        ? [`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/tokens/verify`]
        : []),
      'https://api.cloudflare.com/client/v4/user/tokens/verify',
    ];
    let lastStatus: string | null = null;
    for (const endpoint of verifyEndpoints) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      try {
        const verifyRes = await fetch(endpoint, {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${apiToken}`,
            Accept: 'application/json',
          },
        });
        if (verifyRes.ok) {
          const data = (await verifyRes.json()) as {
            success?: boolean;
            result?: { status?: string };
          };
          const tokenStatus = typeof data.result?.status === 'string' ? data.result.status : 'active';
          const tokenVerified = Boolean(data.success && (!tokenStatus || tokenStatus === 'active'));
          cachedCfTokenCheck = { expiresAt: now + 5 * 60 * 1000, tokenVerified, tokenStatus };
          return { tokenVerified, tokenStatus };
        }
        lastStatus = `http-${verifyRes.status}`;
      } catch {
        // try next endpoint
      } finally {
        clearTimeout(timer);
      }
    }
    cachedCfTokenCheck = { expiresAt: now + 60 * 1000, tokenVerified: false, tokenStatus: lastStatus };
    return { tokenVerified: false, tokenStatus: lastStatus };
  }

  async function probeWorkerJsonApiCached(workerOrigin: URL): Promise<boolean> {
    const now = Date.now();
    if (
      cachedWorkerJsonProbe &&
      cachedWorkerJsonProbe.origin === workerOrigin.origin &&
      cachedWorkerJsonProbe.expiresAt > now
    ) {
      return cachedWorkerJsonProbe.supportsJsonApi;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const target = new URL('/api/cloudflare/status', workerOrigin);
      const res = await fetch(target.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const supportsJsonApi = res.ok && contentType.includes('application/json');
      cachedWorkerJsonProbe = {
        origin: workerOrigin.origin,
        expiresAt: now + 5 * 60 * 1000,
        supportsJsonApi,
      };
      return supportsJsonApi;
    } catch {
      cachedWorkerJsonProbe = {
        origin: workerOrigin.origin,
        expiresAt: now + 2 * 60 * 1000,
        supportsJsonApi: false,
      };
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  app.get('/api/cloudflare/status', guards.requireAdminOrFounder, async (_req, res) => {
    const workerUrlEnv = process.env.CLOUDFLARE_AI_WORKER_URL?.trim() || '';
    const validWorkerOrigin = workerUrlEnv ? await validateCloudflareWorkerOrigin(workerUrlEnv) : null;
    const workerSupportsJson = validWorkerOrigin ? await probeWorkerJsonApiCached(validWorkerOrigin) : false;
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() || '';
    const hasAccountId = Boolean(accountId);
    const hasApiToken = Boolean(apiToken);
    const hasDirectRest = hasAccountId && hasApiToken;
    const hasKlipy = Boolean(process.env.KLIPY_API_KEY?.trim());
    const model = sanitizeCfModel(process.env.CLOUDFLARE_AI_MODEL);
    const tokenCheck = hasApiToken
      ? await verifyCloudflareTokenCached(apiToken, accountId)
      : { tokenVerified: false, tokenStatus: null };

    const mode = workerSupportsJson
      ? 'worker-url'
      : hasDirectRest
        ? 'direct-rest'
        : validWorkerOrigin
          ? 'worker-url'
          : 'self-wired-ready';

    const gifProvider = workerSupportsJson
      ? 'cloudflare-worker'
      : hasKlipy
        ? 'klipy'
        : 'self-wired';

    res.json({
      connected: mode !== 'self-wired-ready',
      mode,
      model,
      gifProvider,
      workerHost: validWorkerOrigin ? validWorkerOrigin.hostname : null,
      workerJsonApiReady: workerSupportsJson,
      hasWorkerSecret: Boolean(process.env.CLOUDFLARE_WORKER_SECRET?.trim()),
      hasDirectRest,
      tokenVerified: tokenCheck.tokenVerified,
      tokenStatus: tokenCheck.tokenStatus,
      hasKlipy,
    });
  });

  const aiRateLimitMap = new Map<string, { count: number; resetAt: number }>();
  const AI_RATE_LIMIT_MAX = 20;
  const AI_RATE_LIMIT_WINDOW_MS = 60_000;

  app.post('/api/cloudflare/ai', guards.requireAuth, async (req: AuthenticatedRequest, res) => {
    const uid = req.actor?.uid || '';
    const nowMs = Date.now();
    const bucket = aiRateLimitMap.get(uid);
    if (bucket && bucket.resetAt > nowMs) {
      if (bucket.count >= AI_RATE_LIMIT_MAX) {
        res.status(429).json({
          ok: false,
          error: 'חרגת ממגבלת הבקשות לדקה. נסה שוב בעוד רגע.',
        });
        return;
      }
      bucket.count += 1;
    } else {
      aiRateLimitMap.set(uid, { count: 1, resetAt: nowMs + AI_RATE_LIMIT_WINDOW_MS });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      mode?: unknown;
      prompt?: unknown;
      subsite?: unknown;
    };
    const mode =
      body.mode === 'ping' || body.mode === 'funny-reply' || body.mode === 'gif-caption'
        ? body.mode
        : 'gif-caption';
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 240) : '';
    const subsite = typeof body.subsite === 'string' ? body.subsite.trim().slice(0, 32) : 'forum';

    const workerUrlEnv = process.env.CLOUDFLARE_AI_WORKER_URL?.trim() || '';
    const workerSecret = process.env.CLOUDFLARE_WORKER_SECRET?.trim() || '';
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() || '';
    const model = sanitizeCfModel(process.env.CLOUDFLARE_AI_MODEL);

    const parseReactionPayload = (rawPayload: unknown) => {
      const fallback = buildLocalAiReaction(prompt);
      const extractFromObj = (parsed: Record<string, unknown>) => {
        const rawTheme = typeof parsed.theme === 'string' ? parsed.theme.trim() : '';
        const theme: SelfWiredGifTheme =
          rawTheme in GIF_CARD_THEMES ? (rawTheme as SelfWiredGifTheme) : fallback.theme;
        const title =
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title.trim().slice(0, 32)
            : fallback.title;
        const caption =
          typeof parsed.caption === 'string' && parsed.caption.trim()
            ? parsed.caption.trim().slice(0, 48)
            : fallback.caption;
        const emoji =
          typeof parsed.emoji === 'string' && parsed.emoji.trim()
            ? parsed.emoji.trim().slice(0, 8)
            : fallback.emoji;
        return {
          reaction: { title, caption, emoji, theme },
          readableReply: `${title} · ${caption}`,
        };
      };

      if (rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload)) {
        return extractFromObj(rawPayload as Record<string, unknown>);
      }

      const rawText = typeof rawPayload === 'string' ? rawPayload.trim() : '';
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          const parsed = JSON.parse(match[0]) as Record<string, unknown>;
          return extractFromObj(parsed);
        } catch {
          // fall through to clean text extraction
        }
      }
      const cleaned = rawText.replace(/["{}\n]/g, '').trim();
      return {
        reaction: {
          ...fallback,
          title: cleaned.slice(0, 32) || fallback.title,
        },
        readableReply: cleaned || `${fallback.title} · ${fallback.caption}`,
      };
    };

    const startedAt = Date.now();

    // Path A: User's deployed Cloudflare Worker URL (CLOUDFLARE_AI_WORKER_URL) — only when worker exposes JSON API
    if (workerUrlEnv) {
      const workerOrigin = await validateCloudflareWorkerOrigin(workerUrlEnv);
      if (!workerOrigin) {
        res.status(400).json({ ok: false, error: 'כתובת CLOUDFLARE_AI_WORKER_URL חייבת להיות כתובת HTTPS ציבורית תקינה.' });
        return;
      }
      const workerSupportsJson = await probeWorkerJsonApiCached(workerOrigin);
      if (workerSupportsJson) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
          const target = new URL('/ai', workerOrigin);
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          };
          if (workerSecret) headers.Authorization = `Bearer ${workerSecret}`;

          const cfRes = await fetch(target.toString(), {
            method: 'POST',
            signal: controller.signal,
            headers,
            body: JSON.stringify({ mode, prompt, subsite, locale: 'he-IL' }),
          });
          const ct = (cfRes.headers.get('content-type') || '').toLowerCase();

          if (cfRes.ok && ct.includes('application/json')) {
            const data = (await cfRes.json()) as { reply?: unknown; response?: unknown; model?: string };
            const rawPayload = data.reply ?? data.response ?? '';
            const { reaction, readableReply } = parseReactionPayload(rawPayload);
            const cardUrl = buildSelfWiredCardUrl({ ...reaction, tag: 'CF AI ⚡' });
            res.json({
              ok: true,
              connected: true,
              provider: 'cloudflare-worker',
              model: data.model || model,
              latencyMs: Date.now() - startedAt,
              reply: readableReply,
              gifCard: {
                id: `cf-ai-${Date.now().toString(36)}`,
                title: `${reaction.title} — ${reaction.caption}`,
                previewUrl: cardUrl,
                gifUrl: cardUrl,
                source: 'cloudflare-ai',
              },
            });
            return;
          }
        } catch {
          // Fall through to direct REST API or graceful fallback
        } finally {
          clearTimeout(timer);
        }
      }
    }

    // Path B: Direct Cloudflare Workers AI REST API (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN)
    if (accountId && apiToken && /^[a-z0-9]{16,64}$/i.test(accountId)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const systemPrompt =
          mode === 'ping'
            ? 'Reply in Hebrew in 6 words max confirming Cloudflare Workers AI is online.'
            : 'אתה יוצר תגובות GIF שנונות בעברית לקהילת chatfxp.com בישראל. החזר JSON בלבד ללא טקסט נוסף: {"title":"עד 4 מילים","caption":"עד 6 מילים","emoji":"אימוג׳י אחד","theme":"fire|neon|army|pride|pink|ocean|gold|cyber"}';

        const cfRestRes = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${apiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: [
                { role: 'system', content: systemPrompt },
                {
                  role: 'user',
                  content:
                    mode === 'ping'
                      ? 'אשר חיבור ל-chatfxp.com'
                      : prompt || `צור תגובת GIF מצחיקה לפורום ${subsite}`,
                },
              ],
              max_tokens: mode === 'ping' ? 40 : 120,
            }),
          },
        );

        if (cfRestRes.ok) {
          const data = (await cfRestRes.json()) as {
            success?: boolean;
            result?: { response?: unknown };
          };
          const rawPayload = data.result?.response ?? '';
          const { reaction, readableReply } = parseReactionPayload(rawPayload);
          const cardUrl = buildSelfWiredCardUrl({ ...reaction, tag: 'CF AI ⚡' });
          res.json({
            ok: true,
            connected: true,
            provider: 'cloudflare-rest-ai',
            model,
            latencyMs: Date.now() - startedAt,
            reply: readableReply,
            gifCard: {
              id: `cf-rest-${Date.now().toString(36)}`,
              title: `${reaction.title} — ${reaction.caption}`,
              previewUrl: cardUrl,
              gifUrl: cardUrl,
              source: 'cloudflare-ai',
            },
          });
          return;
        }
      } catch {
        // Fall through to self-wired fallback below
      } finally {
        clearTimeout(timer);
      }
    }

    // Path C: Instant self-wired local reaction generator (works out-of-the-box before Cloudflare secrets are added)
    const localReaction = buildLocalAiReaction(prompt);
    const cardUrl = buildSelfWiredCardUrl({ ...localReaction, tag: 'SELF-WIRED' });
    res.json({
      ok: true,
      connected: false,
      provider: 'self-wired-local',
      model,
      latencyMs: Date.now() - startedAt,
      reply:
        mode === 'ping'
          ? 'מנוע התגובות העצמאי פעיל ומוכן כברירת מחדל.'
          : `${localReaction.title} · ${localReaction.caption}`,
      gifCard: {
        id: `sw-ai-${Date.now().toString(36)}`,
        title: `${localReaction.title} — ${localReaction.caption}`,
        previewUrl: cardUrl,
        gifUrl: cardUrl,
        source: 'self-wired',
      },
    });
  });

  app.get('/api/cloudflare/worker-template', guards.requireAdminOrFounder, (_req, res) => {
    res.json({
      domain: 'chatfxp.com',
      subdomains: [
        'forum.chatfxp.com',
        'marketplace.chatfxp.com',
        'dating.chatfxp.com',
        'shlish.chatfxp.com',
        'babylee.chatfxp.com',
        'jobs.chatfxp.com',
        'partners.chatfxp.com',
        'nightlife.chatfxp.com',
        'proud.chatfxp.com',
        'girls.chatfxp.com',
        'tips.chatfxp.com',
        'ask.chatfxp.com',
        'news.chatfxp.com',
        'meme.chatfxp.com',
        'stage.chatfxp.com',
        'schoolsux.chatfxp.com',
        'hevre.chatfxp.com',
        'mekusharim.chatfxp.com',
        'sector51.chatfxp.com',
      ],
      script: getCloudflareWorkerTemplate(),
      wranglerToml: getCloudflareWranglerTemplate(),
    });
  });

  app.get('/api/cloudflare/domains', (req, res) => {
    const rawHost =
      (req.headers['x-forwarded-host'] as string | undefined) ||
      (req.headers.host as string | undefined) ||
      'chatfxp.com';
    const currentHost = rawHost.split(',')[0].trim().split(':')[0].toLowerCase();
    const cfRay = (req.headers['cf-ray'] as string | undefined) || '';
    const cfCountry = (req.headers['cf-ipcountry'] as string | undefined) || null;
    const edgeColo = cfRay.includes('-') ? cfRay.split('-').pop() || null : null;

    const domainRows = [
      { subsite: 'forum', domain: 'forum.chatfxp.com', titleHe: 'פורומים, דיונים וקהילות' },
      { subsite: 'jobs', domain: 'jobs.chatfxp.com', titleHe: 'עבודה ודרושים' },
      { subsite: 'partners', domain: 'partners.chatfxp.com', titleHe: 'שותפים לטיול' },
      { subsite: 'nightlife', domain: 'nightlife.chatfxp.com', titleHe: 'חיי לילה וצלמים' },
      { subsite: 'proud', domain: 'proud.chatfxp.com', titleHe: 'גאווה ולהט"ב' },
      { subsite: 'girls', domain: 'girls.chatfxp.com', titleHe: 'בנות בלבד' },
      { subsite: 'marketplace', domain: 'marketplace.chatfxp.com', titleHe: 'מרקטפלייס יד שנייה' },
      { subsite: 'dating', domain: 'dating.chatfxp.com', titleHe: 'היכרויות' },
      { subsite: 'shlish', domain: 'shlish.chatfxp.com', titleHe: 'שליש דתיים' },
      { subsite: 'babylee', domain: 'babylee.chatfxp.com', titleHe: 'בייבילי הורות משותפת' },
      { subsite: 'tips', domain: 'tips.chatfxp.com', titleHe: 'טיפים ופרחים' },
      { subsite: 'ask', domain: 'ask.chatfxp.com', titleHe: 'ייעוץ וסקרים' },
      { subsite: 'news', domain: 'news.chatfxp.com', titleHe: 'חדשות RSS ואבטחה' },
      { subsite: 'meme', domain: 'meme.chatfxp.com', titleHe: 'מימים והומור' },
      { subsite: 'stage', domain: 'stage.chatfxp.com', titleHe: 'במה · ספרות ושירה' },
      { subsite: 'schoolsux', domain: 'schoolsux.chatfxp.com', titleHe: 'סקולסאקס · סיכומים לבגרות' },
      { subsite: 'hevre', domain: 'hevre.chatfxp.com', titleHe: 'חבר׳ה · תיכון, אוניברסיטה וצבא' },
      { subsite: 'mekusharim', domain: 'mekusharim.chatfxp.com', titleHe: 'מקושרים · דילים, יח״צ ומעריצים' },
      { subsite: 'sector51', domain: 'sector51.chatfxp.com', titleHe: 'סקטור 51 · חומרה, KSP/Ivory ו-AI' },
    ];

    const matched =
      domainRows.find(
        (r) => r.domain === currentHost || currentHost.startsWith(`${r.subsite}.`),
      ) || domainRows[0];

    res.json({
      ok: true,
      isCloudflareEdge: Boolean(cfRay),
      currentHost,
      matchedSubsite: matched.subsite,
      rootDomain: 'chatfxp.com',
      edgeColo,
      edgeCountry: cfCountry,
      domains: domainRows.map((row) => ({
        ...row,
        defaultDomain: row.domain,
        active: row.subsite === matched.subsite,
      })),
    });
  });

  // ================= YOUTUBE PUBLIC PODCAST & CHANNEL FEED (KEYLESS ATOM PROXY) =================
  interface YouTubeFeedVideo {
    videoId: string;
    title: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    watchUrl: string;
    thumbnailUrl: string;
  }

  const ytFeedCache = new Map<string, { fetchedAt: number; channelTitle: string; items: YouTubeFeedVideo[] }>();
  const YT_FEED_TTL_MS = 10 * 60_000;

  app.get('/api/youtube/feed', async (req, res) => {
    const channelId = typeof req.query.channelId === 'string' ? req.query.channelId.trim() : '';
    if (!/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) {
      res.status(400).json({ ok: false, error: 'מזהה ערוץ YouTube לא תקין (חייב להתחיל ב-UC).' });
      return;
    }

    const cached = ytFeedCache.get(channelId);
    if (cached && Date.now() - cached.fetchedAt < YT_FEED_TTL_MS) {
      res.json({ ok: true, channelId, channelTitle: cached.channelTitle, items: cached.items, cached: true });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
      const ytRes = await fetch(feedUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'chatfxp-youtube-feed/1.0',
          Accept: 'application/atom+xml, application/xml, text/xml',
        },
      });
      if (!ytRes.ok) {
        res.status(502).json({ ok: false, error: `לא ניתן לטעון כרגע את הערוץ (${ytRes.status}).` });
        return;
      }
      const xml = await ytRes.text();
      const channelTitle = extractXmlTag(xml, 'title') || 'ערוץ YouTube';
      const entryBlocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
      const items: YouTubeFeedVideo[] = [];

      for (const block of entryBlocks.slice(0, 8)) {
        const videoId = extractXmlTag(block, 'yt:videoId');
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue;
        const title = extractXmlTag(block, 'title');
        if (!title) continue;
        const publishedAt = extractXmlTag(block, 'published') || new Date().toISOString();
        const authorName = extractXmlTag(block, 'name') || channelTitle;
        items.push({
          videoId,
          title: title.slice(0, 160),
          channelId,
          channelTitle: authorName.slice(0, 80),
          publishedAt,
          watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
      }

      ytFeedCache.set(channelId, { fetchedAt: Date.now(), channelTitle, items });
      res.json({ ok: true, channelId, channelTitle, items, cached: false });
    } catch {
      res.status(502).json({ ok: false, error: 'החיבור ל-YouTube נקטע זמנית. נסה שוב.' });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/youtube/resolve', async (req, res) => {
    const rawInput = typeof req.query.input === 'string' ? req.query.input.trim().slice(0, 240) : '';
    if (!rawInput) {
      res.status(400).json({ ok: false, error: 'הזן כתובת ערוץ YouTube או @handle.' });
      return;
    }

    // Direct channel ID (UC...)
    if (/^UC[a-zA-Z0-9_-]{22}$/.test(rawInput)) {
      res.json({ ok: true, channelId: rawInput, channelTitle: rawInput });
      return;
    }

    // Build strictly allowlisted YouTube URL
    let targetUrl: URL;
    try {
      if (rawInput.startsWith('@') && /^@[a-zA-Z0-9._-]{2,60}$/.test(rawInput)) {
        targetUrl = new URL(`https://www.youtube.com/${rawInput}`);
      } else {
        targetUrl = new URL(rawInput.startsWith('http') ? rawInput : `https://${rawInput}`);
      }
    } catch {
      res.status(400).json({ ok: false, error: 'קישור YouTube לא תקין.' });
      return;
    }

    const allowedHosts = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be']);
    if (targetUrl.protocol !== 'https:' || !allowedHosts.has(targetUrl.hostname.toLowerCase())) {
      res.status(400).json({ ok: false, error: 'מותרים קישורי youtube.com או youtu.be בלבד.' });
      return;
    }

    const directChannelMatch = targetUrl.pathname.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (directChannelMatch) {
      res.json({ ok: true, channelId: directChannelMatch[1], channelTitle: directChannelMatch[1] });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const ytRes = await fetch(targetUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; chatfxp-resolver/1.0)',
          'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
        },
      });
      if (!ytRes.ok) {
        res.status(404).json({ ok: false, error: 'לא נמצא ערוץ YouTube בכתובת הזו.' });
        return;
      }
      const html = await ytRes.text();
      const idMatch =
        html.match(/<meta\s+itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ||
        html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/);
      if (!idMatch) {
        res.status(404).json({ ok: false, error: 'לא הצלחנו לזהות מזהה ערוץ מהקישור. נסה להדביק קישור ישיר לערוץ או @handle.' });
        return;
      }
      const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]{1,120})"/i);
      const rawTitle = titleMatch ? stripXml(titleMatch[1]).replace(/\s*-\s*YouTube$/i, '').trim() : idMatch[1];
      res.json({ ok: true, channelId: idMatch[1], channelTitle: rawTitle || idMatch[1] });
    } catch {
      res.status(502).json({ ok: false, error: 'שגיאה בפענוח קישור הערוץ מול YouTube.' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Public Nightlife Cities & Venues ingestion from https://laila-nightlife.com/cities
  const LAILA_ORIGIN = 'https://laila-nightlife.com';
  const LAILA_CACHE_TTL_MS = 30 * 60 * 1000;
  let lailaCitiesCache: { expiresAt: number; data: unknown } | null = null;
  const lailaCityVenuesCache = new Map<string, { expiresAt: number; data: unknown }>();

  const decodeLailaHtml = (raw: string): string =>
    raw
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const safeHttpsUrl = (raw: string): string => {
    try {
      const cleaned = raw.replace(/&amp;/g, '&').trim();
      const u = new URL(cleaned);
      if (u.protocol === 'https:') return u.toString();
      return '';
    } catch {
      return '';
    }
  };

  app.get('/api/nightlife/laila-cities', async (_req, res) => {
    const now = Date.now();
    if (lailaCitiesCache && lailaCitiesCache.expiresAt > now) {
      res.json(lailaCitiesCache.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(`${LAILA_ORIGIN}/cities`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPNightlifeSync/1.0)',
          'Accept-Language': 'he-IL,he;q=0.9',
        },
      });
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: 'Upstream unavailable' });
        return;
      }
      const html = await upstream.text();
      const regions: Array<{
        id: string;
        nameHe: string;
        url: string;
        citiesCount: number;
        totalVenues: number;
        totalEvents: number;
        cities: Array<{
          slug: string;
          nameHe: string;
          regionId: string;
          regionNameHe: string;
          venuesCount: number;
          eventsCount: number;
          venuesUrl: string;
          eventsUrl: string | null;
        }>;
      }> = [];

      const sectionRe =
        /<section class="pgroup"[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g;
      let m: RegExpExecArray | null;
      while ((m = sectionRe.exec(html)) !== null) {
        const regionId = m[1].replace(/^r-/, '').replace(/[^a-z0-9_-]/gi, '');
        const block = m[2];
        const h2Link = block.match(/<h2[^>]*><a href="(\/venues\/region\/[a-z0-9-]+)">([^<]+)<\/a>/);
        const regionName = h2Link ? decodeLailaHtml(h2Link[2]) : regionId;
        const regionPath = h2Link ? h2Link[1] : '/cities';

        const cities: Array<{
          slug: string;
          nameHe: string;
          regionId: string;
          regionNameHe: string;
          venuesCount: number;
          eventsCount: number;
          venuesUrl: string;
          eventsUrl: string | null;
        }> = [];

        const liRe = /<li>([\s\S]*?)<\/li>/g;
        let lm: RegExpExecArray | null;
        while ((lm = liRe.exec(block)) !== null) {
          const li = lm[1];
          const cityLink = li.match(/<a href="\/venues\/([a-z0-9-]+)">([^<]+)<\/a>/);
          if (!cityLink) continue;
          const slug = cityLink[1];
          const nameHe = decodeLailaHtml(cityLink[2]);
          const venuesNumMatch = li.match(/<small>(\d+)\s*מקומות/);
          const venuesCount = venuesNumMatch
            ? Number(venuesNumMatch[1])
            : li.includes('מקום אחד')
              ? 1
              : 0;
          const eventsMatch = li.match(/<a href="\/events\/[a-z0-9-]+">(\d+)\s*אירועים<\/a>/);
          const eventsCount = eventsMatch
            ? Number(eventsMatch[1])
            : li.includes('אירוע אחד')
              ? 1
              : 0;
          cities.push({
            slug,
            nameHe,
            regionId,
            regionNameHe: regionName,
            venuesCount,
            eventsCount,
            venuesUrl: `${LAILA_ORIGIN}/venues/${slug}`,
            eventsUrl: eventsCount > 0 ? `${LAILA_ORIGIN}/events/${slug}` : null,
          });
        }

        regions.push({
          id: regionId,
          nameHe: regionName,
          url: `${LAILA_ORIGIN}${regionPath}`,
          citiesCount: cities.length,
          totalVenues: cities.reduce((acc, c) => acc + c.venuesCount, 0),
          totalEvents: cities.reduce((acc, c) => acc + c.eventsCount, 0),
          cities,
        });
      }

      const payload = {
        ok: true,
        source: `${LAILA_ORIGIN}/cities`,
        fetchedAt: new Date().toISOString(),
        live: true,
        totalRegions: regions.length,
        totalCities: regions.reduce((a, r) => a + r.citiesCount, 0),
        totalVenues: regions.reduce((a, r) => a + r.totalVenues, 0),
        totalEvents: regions.reduce((a, r) => a + r.totalEvents, 0),
        regions,
      };
      lailaCitiesCache = { expiresAt: now + LAILA_CACHE_TTL_MS, data: payload };
      res.json(payload);
    } catch {
      res.status(502).json({ ok: false, error: 'Failed to sync laila-nightlife cities' });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/nightlife/laila-city/:slug', async (req, res) => {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9-]{1,64}$/.test(rawSlug)) {
      res.status(400).json({ ok: false, error: 'Invalid city slug' });
      return;
    }

    const now = Date.now();
    const cached = lailaCityVenuesCache.get(rawSlug);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(`${LAILA_ORIGIN}/venues/${encodeURIComponent(rawSlug)}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPNightlifeSync/1.0)',
          'Accept-Language': 'he-IL,he;q=0.9',
        },
      });
      if (!upstream.ok) {
        res.status(404).json({ ok: false, error: 'City venues not found' });
        return;
      }
      const html = await upstream.text();
      const venues: Array<{
        slug: string;
        nameHe: string;
        categoryHe: string;
        hoursHe: string;
        addressHe: string;
        logoUrl: string;
        verified: boolean;
        lat: number | null;
        lng: number | null;
        url: string;
      }> = [];

      const cardRe = /<article class="pcard pvn"([^>]*)>([\s\S]*?)<\/article>/g;
      let cm: RegExpExecArray | null;
      while ((cm = cardRe.exec(html)) !== null && venues.length < 120) {
        const attrs = cm[1];
        const inner = cm[2];
        const linkMatch = inner.match(/href="\/venue\/([a-z0-9-]+)"/);
        if (!linkMatch) continue;
        const slug = linkMatch[1];
        const nameMatch = inner.match(/<h3>([\s\S]*?)<\/h3>/);
        const nameHe = nameMatch ? decodeLailaHtml(nameMatch[1]) : slug;
        const catMatch = inner.match(/<span class="pcard-tag[^"]*">([\s\S]*?)<\/span>/);
        const categoryHe = catMatch ? decodeLailaHtml(catMatch[1]) : 'בר / חיי לילה';
        const openMatch = inner.match(/<span class="pv-open">([\s\S]*?)<\/span>/);
        const hoursHe = openMatch ? decodeLailaHtml(openMatch[1]) : '';
        const addrMatch = inner.match(/<p class="pcard-venue">([\s\S]*?)<\/p>/);
        const addressHe = addrMatch ? decodeLailaHtml(addrMatch[1]) : '';
        const imgMatch = inner.match(/<img[^>]+src="([^"]+)"/);
        const logoUrl = imgMatch ? safeHttpsUrl(imgMatch[1]) : '';
        const latMatch = attrs.match(/data-lat="(-?\d+(?:\.\d+)?)"/);
        const lngMatch = attrs.match(/data-lng="(-?\d+(?:\.\d+)?)"/);

        venues.push({
          slug,
          nameHe,
          categoryHe,
          hoursHe,
          addressHe,
          logoUrl,
          verified: inner.includes('pv-verified'),
          lat: latMatch ? Number(latMatch[1]) : null,
          lng: lngMatch ? Number(lngMatch[1]) : null,
          url: `${LAILA_ORIGIN}/venue/${slug}`,
        });
      }

      const payload = {
        ok: true,
        slug: rawSlug,
        source: `${LAILA_ORIGIN}/venues/${rawSlug}`,
        fetchedAt: new Date().toISOString(),
        totalCount: venues.length,
        venues,
      };
      lailaCityVenuesCache.set(rawSlug, { expiresAt: now + LAILA_CACHE_TTL_MS, data: payload });
      res.json(payload);
    } catch {
      res.status(502).json({ ok: false, error: 'Failed to load city venues' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Public Israeli Standup Podcast RSS Audio Streamer (strictly allowlisted official RSS feeds)
  const HEBREW_STANDUP_RSS_FEEDS: Record<
    string,
    { titleHe: string; hostsHe: string; rssUrl: string; spotifyUrl?: string }
  > = {
    dov: {
      titleHe: 'לשחרר את הדב',
      hostsHe: 'דב נבון ונדב פרישמן · בית הפודיום',
      rssUrl: 'https://feeds.megaphone.fm/POLTD4092016598',
      spotifyUrl: 'https://open.spotify.com/show/6bcWODxao3AI48YzWpF6g5',
    },
    yitzhaki: {
      titleHe: 'בגג של יצחקי',
      hostsHe: 'אסף יצחקי וסטנדאפיסטים אורחים',
      rssUrl: 'https://feeds.transistor.fm/7491e803-4380-4b16-af05-0e30d031de2e',
    },
    'tzach-noam': {
      titleHe: 'נו מה עכשיו? · צח רוקח ונועם אונגר',
      hostsHe: 'צח רוקח ונועם אונגר · TOX10',
      rssUrl: 'https://anchor.fm/s/fca75880/podcast/rss',
    },
    amiram: {
      titleHe: 'אמירם וחברים טובים',
      hostsHe: 'אמירם טובים וחברים',
      rssUrl: 'https://anchor.fm/s/e7a83cc4/podcast/rss',
      spotifyUrl: 'https://open.spotify.com/show/6FMwhXdlY3KTmKalpA0Oj5',
    },
    keves: {
      titleHe: 'כבש הכבשים',
      hostsHe: 'נועם סלע ודור יתח · אולפני ספיקרס',
      rssUrl: 'https://anchor.fm/s/101adc5e4/podcast/rss',
    },
    'keves-live': {
      titleHe: 'כבש לייב · Keves LIVE',
      hostsHe: 'דור יתח, נועם סלע ומתן פרץ · אולפני חיידק',
      rssUrl: 'https://anchor.fm/s/10f2672d4/podcast/rss',
    },
  };
  const podcastFeedCache = new Map<string, { expiresAt: number; data: unknown }>();

  app.get('/api/audio/podcast-episodes', async (req, res) => {
    const showKey = String(req.query.show || '').trim().toLowerCase();
    const feedDef = HEBREW_STANDUP_RSS_FEEDS[showKey];
    if (!feedDef) {
      res.status(400).json({ ok: false, error: 'Unknown show key' });
      return;
    }

    const now = Date.now();
    const cached = podcastFeedCache.get(showKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(feedDef.rssUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPPodcastPlayer/1.0)' },
      });
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: 'Podcast RSS unavailable' });
        return;
      }
      const xml = await upstream.text();
      const items: Array<{
        id: string;
        title: string;
        audioUrl: string;
        pubDate: string;
        duration: string;
      }> = [];

      const itemRe = /<item>([\s\S]*?)<\/item>/gi;
      let match: RegExpExecArray | null;
      while ((match = itemRe.exec(xml)) !== null && items.length < 15) {
        const block = match[1];
        const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
        const encMatch = block.match(/<enclosure[^>]+url="([^"]+)"/i);
        const dateMatch = block.match(/<pubDate>([^<]+)<\/pubDate>/i);
        const durMatch = block.match(/<itunes:duration>([^<]+)<\/itunes:duration>/i);
        const audioUrl = encMatch ? safeHttpsUrl(encMatch[1]) : '';
        if (!audioUrl) continue;
        items.push({
          id: `${showKey}-${items.length}`,
          title: titleMatch ? decodeLailaHtml(titleMatch[1]).slice(0, 140) : feedDef.titleHe,
          audioUrl,
          pubDate: dateMatch ? dateMatch[1].trim() : '',
          duration: durMatch ? durMatch[1].trim() : '',
        });
      }

      const payload = {
        ok: true,
        showKey,
        titleHe: feedDef.titleHe,
        hostsHe: feedDef.hostsHe,
        spotifyUrl: feedDef.spotifyUrl || null,
        episodes: items,
      };
      podcastFeedCache.set(showKey, { expiresAt: now + 20 * 60 * 1000, data: payload });
      res.json(payload);
    } catch {
      res.status(502).json({ ok: false, error: 'Failed to load podcast episodes' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Strictly allowlisted & live-verified YouTube Channel Atom Feeds (auto-updates live with zero admin maintenance)
  const YOUTUBE_CHANNEL_FEEDS: Record<
    string,
    { titleHe: string; channelId: string; titleMustInclude?: string }
  > = {
    'shahar-new': {
      titleHe: 'שחר חסון · חדש בלבד',
      channelId: 'UCVbCUgpl_9DA0iUsS_rkIbQ',
      titleMustInclude: 'שחר חסון',
    },
    'comedy-bar': {
      titleHe: 'קומבי בר · Comedy Bar T.V',
      channelId: 'UCVbCUgpl_9DA0iUsS_rkIbQ',
    },
    'standup-factory': {
      titleHe: 'סטנד אפ פקטורי · Standup Factory',
      channelId: 'UCkUoCQS3XwTAXy-9s7InvdQ',
    },
    mimofr: {
      titleHe: 'mimofr · Beats & Visualizers',
      channelId: 'UCzUSkJEc1bqP9RbSr-Z8qiA',
    },
    'offer-nissim': {
      titleHe: 'Offer Nissim Official · עופר ניסים',
      channelId: 'UCuGYcNwcMfu_x8DcWSWcUiA',
    },
    'noa-kirel': {
      titleHe: 'נועה קירל · Noa Kirel Official',
      channelId: 'UC7sHZrh1-mdwyBLq52m1MSw',
    },
    'tuna-official': {
      titleHe: 'טונה · Tuna Official',
      channelId: 'UCLCxf465pPOvPkEBJhN0ddg',
    },
    'alon-ulman': {
      titleHe: 'אלון אולמן · קואוצ׳ינג ומנטליות',
      channelId: 'UC3YK0n6GFBdiyI5Z6yspI7w',
    },
    'rav-zamir': {
      titleHe: 'הרב זמיר כהן · שיעורים וזוגיות',
      channelId: 'UCQDDeGFnMl4Wj7QogO_5Gvg',
    },
    'kan11-live': {
      titleHe: 'כאן חדשות · תאגיד השידור הישראלי',
      channelId: 'UC_HwfTAcjBESKZRJq6BTCpg',
    },
    'n12-news': {
      titleHe: 'החדשות N12 · מהדורות ועדכונים',
      channelId: 'UCZH1ZFHSLSZEh_Ek2L-vrgA',
    },
    'linus-tech': {
      titleHe: 'Linus Tech Tips · חומרה וגיימינג',
      channelId: 'UCXuqSBlHAE6Xw-yeJA0Tunw',
    },
    'unbox-therapy': {
      titleHe: 'Unbox Therapy · אנבוקסינג וגאדג׳טים',
      channelId: 'UCsTcErHg8oDvUnTzoqsYeNw',
    },
  };
  const youtubeFeedCache = new Map<string, { expiresAt: number; data: unknown }>();
  const mediaVerifyCache = new Map<string, { expiresAt: number; ok: boolean; title?: string }>();

  async function fetchYouTubeChannelEntries(channelKey: string): Promise<Array<{ videoId: string; title: string; published: string; channelTitle: string }>> {
    const def = YOUTUBE_CHANNEL_FEEDS[channelKey];
    if (!def) return [];
    const now = Date.now();
    const cached = youtubeFeedCache.get(channelKey) as
      | { expiresAt: number; data: { ok: boolean; videos: Array<{ videoId: string; title: string; published: string }> } }
      | undefined;
    if (cached && cached.expiresAt > now && Array.isArray(cached.data?.videos)) {
      return cached.data.videos.map((v) => ({ ...v, channelTitle: def.titleHe }));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const upstream = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(def.channelId)}`,
        {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPMediaPlayer/1.0)' },
        },
      );
      if (!upstream.ok) return [];
      const xml = await upstream.text();
      const videos: Array<{ videoId: string; title: string; published: string }> = [];
      const entryRe = /<entry>([\s\S]*?)<\/entry>/gi;
      let match: RegExpExecArray | null;
      while ((match = entryRe.exec(xml)) !== null && videos.length < 10) {
        const block = match[1];
        const idMatch = block.match(/<yt:videoId>([a-zA-Z0-9_-]{6,20})<\/yt:videoId>/i);
        const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
        const pubMatch = block.match(/<published>([^<]+)<\/published>/i);
        if (!idMatch) continue;
        const title = titleMatch ? decodeLailaHtml(titleMatch[1]).trim().slice(0, 140) : def.titleHe;
        if (def.titleMustInclude && !title.includes(def.titleMustInclude)) continue;
        videos.push({
          videoId: idMatch[1],
          title,
          published: pubMatch ? pubMatch[1].trim() : '',
        });
      }
      const payload = { ok: true, channelKey, titleHe: def.titleHe, videos };
      youtubeFeedCache.set(channelKey, { expiresAt: now + 20 * 60 * 1000, data: payload });
      return videos.map((v) => ({ ...v, channelTitle: def.titleHe }));
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  app.get('/api/audio/youtube-feed', async (req, res) => {
    const channelKey = String(req.query.channel || '').trim().toLowerCase();
    const def = YOUTUBE_CHANNEL_FEEDS[channelKey];
    if (!def) {
      res.status(400).json({ ok: false, error: 'Unknown channel key' });
      return;
    }

    let entries = await fetchYouTubeChannelEntries(channelKey);
    let healedFrom: string | null = null;
    // Auto-heal: if primary channel feed returns empty/fails, seamlessly pull from a live sibling channel
    if (entries.length === 0) {
      const siblingFallbacks: Record<string, string[]> = {
        'shahar-new': ['comedy-bar', 'standup-factory'],
        'comedy-bar': ['standup-factory', 'shahar-new'],
        'standup-factory': ['comedy-bar', 'shahar-new'],
        'kan11-live': ['n12-news'],
        'n12-news': ['kan11-live'],
        'linus-tech': ['unbox-therapy', 'mimofr'],
        'unbox-therapy': ['linus-tech', 'mimofr'],
        'offer-nissim': ['noa-kirel', 'tuna-official'],
        'noa-kirel': ['tuna-official', 'comedy-bar'],
        'tuna-official': ['noa-kirel', 'comedy-bar'],
        'alon-ulman': ['rav-zamir', 'kan11-live'],
        'rav-zamir': ['alon-ulman', 'kan11-live'],
        mimofr: ['tuna-official', 'comedy-bar'],
      };
      for (const backupKey of siblingFallbacks[channelKey] || ['comedy-bar']) {
        const backupEntries = await fetchYouTubeChannelEntries(backupKey);
        if (backupEntries.length > 0) {
          entries = backupEntries;
          healedFrom = backupKey;
          break;
        }
      }
    }

    if (entries.length === 0) {
      res.status(502).json({ ok: false, error: 'YouTube feed unavailable' });
      return;
    }
    res.json({
      ok: true,
      channelKey: healedFrom || channelKey,
      healed: Boolean(healedFrom),
      titleHe: healedFrom ? YOUTUBE_CHANNEL_FEEDS[healedFrom]?.titleHe || def.titleHe : def.titleHe,
      videos: entries.map(({ videoId, title, published }) => ({ videoId, title, published })),
    });
  });

  // Unbreakable YouTube Resolver: always returns an oEmbed-verified embeddable live or recent video (never 404/502)
  const ytSafeResolveCache = new Map<
    string,
    {
      expiresAt: number;
      payload: {
        ok: true;
        videoId: string;
        embedUrl: string;
        watchUrl: string;
        title: string;
        source: 'original' | 'channel_latest' | 'fallback';
        healed: boolean;
        alternates: string[];
      };
    }
  >();

  const VERIFIED_YT_FALLBACK_BY_CAT: Record<string, string[]> = {
    news: ['V93Cl1aX0eU', '21X5lGlDOfg', 'jfKfPfyJRdk'],
    space: ['21X5lGlDOfg', '4xDzrJKXOOY', 'jfKfPfyJRdk'],
    music: ['yj-9VFpM2DQ', 'UbLIF8xuR1s', 'jfKfPfyJRdk'],
    lofi: ['jfKfPfyJRdk', '4xDzrJKXOOY', 'DWcJFNfaw9c'],
    comedy: ['CZZpzX1Cw6U', '1eEQTw3f81U', 'kW7hDkZoY70'],
    tech: ['LE1G-j-CUIw', 'hOI72vkUiYc', '4xDzrJKXOOY'],
    default: ['jfKfPfyJRdk', 'yj-9VFpM2DQ', 'CZZpzX1Cw6U'],
  };

  async function probeYouTubeEmbeddable(videoId: string): Promise<{ ok: boolean; title?: string }> {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return { ok: false };
    const cacheKey = `youtube-mix:track:${videoId}`;
    const cached = mediaVerifyCache.get(cacheKey);
    const now = Date.now();
    if (cached && cached.expiresAt > now) {
      return { ok: cached.ok, title: cached.title };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    try {
      const probe = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
        {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPYtGuard/1.0)' },
        },
      );
      if (probe.ok) {
        const json = (await probe.json().catch(() => ({}))) as { title?: string };
        const title = typeof json.title === 'string' ? json.title.slice(0, 120) : undefined;
        mediaVerifyCache.set(cacheKey, { expiresAt: now + 30 * 60_000, ok: true, title });
        return { ok: true, title };
      }
      mediaVerifyCache.set(cacheKey, { expiresAt: now + 15 * 60_000, ok: false });
      return { ok: false };
    } catch {
      return { ok: false };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchChannelLatestVideoIds(channelId: string): Promise<Array<{ videoId: string; title: string }>> {
    if (!/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) return [];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const feedRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'chatfxp-youtube-guard/1.0' },
        },
      );
      if (!feedRes.ok) return [];
      const xml = await feedRes.text();
      const blocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
      const out: Array<{ videoId: string; title: string }> = [];
      for (const b of blocks.slice(0, 5)) {
        const vid = extractXmlTag(b, 'yt:videoId');
        const title = extractXmlTag(b, 'title');
        if (/^[a-zA-Z0-9_-]{11}$/.test(vid)) {
          out.push({ videoId: vid, title: (title || 'שידור YouTube').slice(0, 120) });
        }
      }
      return out;
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  app.get('/api/youtube/safe-resolve', async (req, res) => {
    const rawVideoId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
    const rawChannelId = typeof req.query.channelId === 'string' ? req.query.channelId.trim() : '';
    const rawChannelKey = typeof req.query.channelKey === 'string' ? req.query.channelKey.trim().toLowerCase() : '';
    const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : 'default';

    const category = Object.prototype.hasOwnProperty.call(VERIFIED_YT_FALLBACK_BY_CAT, rawCategory)
      ? rawCategory
      : 'default';
    const fallbackPool = VERIFIED_YT_FALLBACK_BY_CAT[category] || VERIFIED_YT_FALLBACK_BY_CAT.default;
    const reqCacheKey = `${rawVideoId}|${rawChannelId}|${rawChannelKey}|${category}`;

    const now = Date.now();
    const cached = ytSafeResolveCache.get(reqCacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.payload);
      return;
    }

    const alternates = [...fallbackPool];

    // 1. Prefer live/most-recent channel video when channelId or channelKey is requested
    const channelCandidates: Array<{ videoId: string; title: string }> = [];
    if (rawChannelKey && YOUTUBE_CHANNEL_FEEDS[rawChannelKey]) {
      const entries = await fetchYouTubeChannelEntries(rawChannelKey);
      for (const e of entries.slice(0, 4)) {
        channelCandidates.push({ videoId: e.videoId, title: e.title });
      }
    } else if (/^UC[a-zA-Z0-9_-]{22}$/.test(rawChannelId)) {
      const entries = await fetchChannelLatestVideoIds(rawChannelId);
      channelCandidates.push(...entries);
    }

    for (const c of channelCandidates) {
      const check = await probeYouTubeEmbeddable(c.videoId);
      if (check.ok) {
        const payload = {
          ok: true as const,
          videoId: c.videoId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${c.videoId}?rel=0&modestbranding=1&playsinline=1`,
          watchUrl: `https://www.youtube.com/watch?v=${c.videoId}`,
          title: check.title || c.title,
          source: 'channel_latest' as const,
          healed: Boolean(rawVideoId && rawVideoId !== c.videoId),
          alternates: Array.from(new Set([c.videoId, ...channelCandidates.map((x) => x.videoId), ...alternates])).slice(0, 6),
        };
        ytSafeResolveCache.set(reqCacheKey, { expiresAt: now + 15 * 60_000, payload });
        res.json(payload);
        return;
      }
    }

    // 2. Verify explicitly requested videoId
    if (/^[a-zA-Z0-9_-]{11}$/.test(rawVideoId)) {
      const check = await probeYouTubeEmbeddable(rawVideoId);
      if (check.ok) {
        const payload = {
          ok: true as const,
          videoId: rawVideoId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${rawVideoId}?rel=0&modestbranding=1&playsinline=1`,
          watchUrl: `https://www.youtube.com/watch?v=${rawVideoId}`,
          title: check.title || 'וידאו YouTube',
          source: 'original' as const,
          healed: false,
          alternates: Array.from(new Set([rawVideoId, ...alternates])).slice(0, 6),
        };
        ytSafeResolveCache.set(reqCacheKey, { expiresAt: now + 20 * 60_000, payload });
        res.json(payload);
        return;
      }
    }

    // 3. Guaranteed verified category fallback
    for (const fbId of fallbackPool) {
      const check = await probeYouTubeEmbeddable(fbId);
      if (check.ok) {
        const payload = {
          ok: true as const,
          videoId: fbId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${fbId}?rel=0&modestbranding=1&playsinline=1`,
          watchUrl: `https://www.youtube.com/watch?v=${fbId}`,
          title: check.title || 'שידור חלופי מאומת',
          source: 'fallback' as const,
          healed: true,
          alternates,
        };
        ytSafeResolveCache.set(reqCacheKey, { expiresAt: now + 15 * 60_000, payload });
        res.json(payload);
        return;
      }
    }

    const lastResortId = fallbackPool[0] || 'jfKfPfyJRdk';
    const payload = {
      ok: true as const,
      videoId: lastResortId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${lastResortId}?rel=0&modestbranding=1&playsinline=1`,
      watchUrl: `https://www.youtube.com/watch?v=${lastResortId}`,
      title: 'שידור YouTube חי',
      source: 'fallback' as const,
      healed: true,
      alternates,
    };
    ytSafeResolveCache.set(reqCacheKey, { expiresAt: now + 5 * 60_000, payload });
    res.json(payload);
  });

  // Self-Healing oEmbed Health Verifier (cached 30 min so client auto-heals dead Spotify/YouTube embeds)
  app.get('/api/audio/verify-media', async (req, res) => {
    const engine = String(req.query.engine || '').trim();
    const kind = String(req.query.kind || 'track').trim().toLowerCase();
    const id = String(req.query.id || '').trim();
    if (!id || !/^[a-zA-Z0-9_-]{6,40}$/.test(id)) {
      res.status(400).json({ ok: false, healthy: false });
      return;
    }
    const cacheKey = `${engine}:${kind}:${id}`;
    const now = Date.now();
    const cached = mediaVerifyCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json({ ok: true, healthy: cached.ok, title: cached.title || null, cached: true });
      return;
    }

    let oembedUrl = '';
    if (engine === 'spotify' && ['show', 'episode', 'playlist', 'track', 'album', 'artist'].includes(kind)) {
      oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${kind}/${id}`)}`;
    } else if (engine === 'youtube-mix') {
      oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`;
    } else {
      res.json({ ok: true, healthy: true });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const probe = await fetch(oembedUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPAutoHeal/1.0)' },
      });
      if (probe.ok) {
        const json = (await probe.json().catch(() => ({}))) as { title?: string };
        const title = typeof json.title === 'string' ? json.title.slice(0, 120) : undefined;
        mediaVerifyCache.set(cacheKey, { expiresAt: now + 30 * 60 * 1000, ok: true, title });
        res.json({ ok: true, healthy: true, title: title || null });
        return;
      }
      mediaVerifyCache.set(cacheKey, { expiresAt: now + 15 * 60 * 1000, ok: false });
      res.json({ ok: true, healthy: false, status: probe.status });
    } catch {
      // On transient network timeout, assume healthy so we don't falsely evict valid streams
      res.json({ ok: true, healthy: true, uncertain: true });
    } finally {
      clearTimeout(timer);
    }
  });

  // Live Context-Based Hebrew Trending Video Feed (age-safe, subsite-matched, self-healing)
  app.get('/api/audio/trending-hebrew', async (req, res) => {
    const subsite = String(req.query.subsite || 'forum').trim().toLowerCase();

    const channelMap: Record<string, string[]> = {
      proud: ['offer-nissim', 'noa-kirel', 'comedy-bar'],
      nightlife: ['offer-nissim', 'tuna-official', 'comedy-bar'],
      shlish: ['rav-zamir', 'alon-ulman', 'kan11-live'],
      news: ['kan11-live', 'n12-news', 'rav-zamir'],
      tips: ['alon-ulman', 'kan11-live', 'tuna-official'],
      jobs: ['alon-ulman', 'linus-tech', 'kan11-live'],
      sector51: ['unbox-therapy', 'linus-tech', 'mimofr'],
      meme: ['standup-factory', 'shahar-new', 'comedy-bar'],
      girls: ['noa-kirel', 'offer-nissim', 'comedy-bar'],
      schoolsux: ['noa-kirel', 'tuna-official', 'unbox-therapy'],
      hevre: ['shahar-new', 'tuna-official', 'standup-factory'],
      partners: ['tuna-official', 'offer-nissim', 'comedy-bar'],
      marketplace: ['unbox-therapy', 'shahar-new', 'kan11-live'],
      mekusharim: ['noa-kirel', 'comedy-bar', 'offer-nissim'],
      stage: ['tuna-official', 'mimofr', 'noa-kirel'],
      dating: ['comedy-bar', 'tuna-official', 'alon-ulman'],
      babylee: ['alon-ulman', 'kan11-live', 'rav-zamir'],
      ask: ['alon-ulman', 'comedy-bar', 'kan11-live'],
      forum: ['shahar-new', 'tuna-official', 'kan11-live'],
    };

    const channelOrder = channelMap[subsite] || ['comedy-bar', 'shahar-new', 'kan11-live'];

    const results = await Promise.all(
      channelOrder.slice(0, 3).map((key) => fetchYouTubeChannelEntries(key)),
    );
    const merged: Array<{
      videoId: string;
      title: string;
      published: string;
      channelTitle: string;
      tagHe: string;
    }> = [];
    const seen = new Set<string>();
    for (let i = 0; i < results.length; i++) {
      const list = results[i];
      for (const item of list.slice(0, 3)) {
        if (seen.has(item.videoId)) continue;
        seen.add(item.videoId);
        merged.push({
          ...item,
          tagHe: 'טרנדינג חי',
        });
      }
    }

    // Auto-heal safety net: if all 3 primary channels returned empty, pull from reliable Hebrew standup backup
    if (merged.length === 0) {
      const fallback = await fetchYouTubeChannelEntries('comedy-bar');
      for (const item of fallback.slice(0, 4)) {
        merged.push({ ...item, tagHe: 'סטנדאפ חי' });
      }
    }

    res.json({
      ok: true,
      subsite,
      videos: merged.slice(0, 6),
    });
  });

  // Public Student Study Summaries & Book Reports ingestion from https://www.schoolsucks.co.il/
  const SCHOOLSUX_ORIGIN = 'https://www.schoolsucks.co.il';
  let schoolSuxCatalogCache: { expiresAt: number; data: unknown } | null = null;
  const schoolSuxItemCache = new Map<number, { expiresAt: number; data: unknown }>();

  const decodeSchoolHtmlToPlain = (html: string): string =>
    String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<\/li>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&#8211;/g, '–')
      .replace(/&#8212;/g, '—')
      .replace(/&#8217;/g, "'")
      .replace(/&#8220;|&#8221;|&quot;/g, '"')
      .replace(/&#038;|&amp;/g, '&')
      .replace(/&#039;|&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  app.get('/api/schoolsux/catalog', async (req, res) => {
    const categoryId = req.query.category ? Number(req.query.category) : 0;
    const search = String(req.query.q || '').trim().slice(0, 60);
    const isDefaultQuery = !categoryId && !search;

    const now = Date.now();
    if (isDefaultQuery && schoolSuxCatalogCache && schoolSuxCatalogCache.expiresAt > now) {
      res.json(schoolSuxCatalogCache.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const postsParams = new URLSearchParams({
        per_page: '40',
        _fields: 'id,slug,link,date,title,excerpt,content,categories',
      });
      if (Number.isInteger(categoryId) && categoryId > 0) {
        postsParams.set('categories', String(categoryId));
      }
      if (search) {
        postsParams.set('search', search);
      }

      const [cRes, pRes] = await Promise.all([
        fetch(`${SCHOOLSUX_ORIGIN}/wp-json/wp/v2/categories?per_page=50`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPStudySync/1.0)' },
        }),
        fetch(`${SCHOOLSUX_ORIGIN}/wp-json/wp/v2/posts?${postsParams.toString()}`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPStudySync/1.0)' },
        }),
      ]);
      if (!cRes.ok || !pRes.ok) {
        const qLower = search.toLowerCase();
        const fallbackItems = SCHOOLSUX_CATALOG_SNAPSHOT.items.filter((item) => {
          const catOk = !categoryId || item.categoryIds.includes(categoryId);
          const qOk =
            !qLower ||
            item.titleHe.toLowerCase().includes(qLower) ||
            item.subjectHe.toLowerCase().includes(qLower) ||
            item.excerptHe.toLowerCase().includes(qLower);
          return catOk && qOk;
        });
        res.json({
          ok: true,
          ...SCHOOLSUX_CATALOG_SNAPSHOT,
          live: false,
          fallback: true,
          items: fallbackItems,
        });
        return;
      }
      const rawCats = (await cRes.json()) as Array<{ id: number; name: string; count: number }>;
      const rawPosts = (await pRes.json()) as Array<{
        id: number;
        link: string;
        date: string;
        title?: { rendered?: string };
        excerpt?: { rendered?: string };
        content?: { rendered?: string };
        categories?: number[];
      }>;

      const catMap = new Map<number, string>();
      const categories = rawCats
        .filter((c) => c.count > 0 && c.name)
        .map((c) => {
          const nameHe = decodeSchoolHtmlToPlain(c.name);
          catMap.set(c.id, nameHe);
          return { id: c.id, nameHe, count: c.count };
        })
        .sort((a, b) => b.count - a.count);

      const items = rawPosts.map((p) => {
        const titleHe = decodeSchoolHtmlToPlain(p.title?.rendered || '');
        const fullText = decodeSchoolHtmlToPlain(p.content?.rendered || '');
        const excerptHe =
          decodeSchoolHtmlToPlain(p.excerpt?.rendered || '').slice(0, 240) ||
          fullText.slice(0, 240);
        const subjectHe =
          (p.categories || []).map((id) => catMap.get(id)).filter(Boolean)[0] || 'כללי';
        const wordCount = fullText.split(/\s+/).filter(Boolean).length;
        const isBookReport = /בוק ריפורט|book report|יומן קריאה|ספרות|ניתוח שיר|רומן/i.test(
          `${titleHe} ${subjectHe}`,
        );
        return {
          id: p.id,
          titleHe,
          subjectHe,
          categoryIds: p.categories || [],
          excerptHe,
          previewText: fullText.slice(0, 3500),
          wordCount,
          readMinutes: Math.max(1, Math.ceil(wordCount / 170)),
          isBookReport,
          date: p.date,
          sourceUrl: safeHttpsUrl(p.link) || SCHOOLSUX_ORIGIN,
        };
      });

      const payload = {
        ok: true,
        source: `${SCHOOLSUX_ORIGIN}/`,
        fetchedAt: new Date().toISOString(),
        live: true,
        totalLibraryWorks: categories.reduce((acc, c) => acc + c.count, 0),
        categories,
        items,
      };
      if (isDefaultQuery) {
        schoolSuxCatalogCache = { expiresAt: now + LAILA_CACHE_TTL_MS, data: payload };
      }
      res.json(payload);
    } catch {
      const qLower = search.toLowerCase();
      const fallbackItems = SCHOOLSUX_CATALOG_SNAPSHOT.items.filter((item) => {
        const catOk = !categoryId || item.categoryIds.includes(categoryId);
        const qOk =
          !qLower ||
          item.titleHe.toLowerCase().includes(qLower) ||
          item.subjectHe.toLowerCase().includes(qLower) ||
          item.excerptHe.toLowerCase().includes(qLower);
        return catOk && qOk;
      });
      res.json({
        ok: true,
        ...SCHOOLSUX_CATALOG_SNAPSHOT,
        live: false,
        fallback: true,
        items: fallbackItems,
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/schoolsux/item/:id', async (req, res) => {
    const rawId = String(req.params.id || '').trim();
    if (!/^\d{1,8}$/.test(rawId)) {
      res.status(400).json({ ok: false, error: 'Invalid work ID' });
      return;
    }
    const id = Number(rawId);
    const now = Date.now();
    const cached = schoolSuxItemCache.get(id);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(
        `${SCHOOLSUX_ORIGIN}/wp-json/wp/v2/posts/${id}?_fields=id,link,date,title,content,categories`,
        {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatFXPStudySync/1.0)' },
        },
      );
      if (!upstream.ok) {
        res.status(404).json({ ok: false, error: 'Summary not found' });
        return;
      }
      const post = (await upstream.json()) as {
        id: number;
        link: string;
        date: string;
        title?: { rendered?: string };
        content?: { rendered?: string };
      };
      const fullText = decodeSchoolHtmlToPlain(post.content?.rendered || '').slice(0, 18000);
      const payload = {
        ok: true,
        id: post.id,
        titleHe: decodeSchoolHtmlToPlain(post.title?.rendered || ''),
        fullText,
        wordCount: fullText.split(/\s+/).filter(Boolean).length,
        date: post.date,
        sourceUrl: safeHttpsUrl(post.link) || SCHOOLSUX_ORIGIN,
      };
      schoolSuxItemCache.set(id, { expiresAt: now + LAILA_CACHE_TTL_MS, data: payload });
      res.json(payload);
    } catch {
      res.status(502).json({ ok: false, error: 'Failed to load full summary' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Live 50-User AI Worker Persona Feed Table & Cloudflare Cron Mirror (Free-Tier Safe)
  interface ServerAiFeedPost {
    id: string;
    subsite: 'forum' | 'proud' | 'nightlife' | 'partners' | 'jobs' | 'stage' | 'ask' | 'tips' | 'meme' | 'sector51';
    category: string;
    title: string;
    body: string;
    authorId: string;
    authorName: string;
    authorAvatar: string;
    author_type: 'ai_worker';
    source: 'ai_worker_cron' | 'rss_localized';
    city: string;
    tags: string[];
    price: number;
    imageUrl: string;
    isAnonymous: boolean;
    pollOptions: string[];
    likesCount: number;
    commentsCount: number;
    isPublic: true;
    createdAt: string;
  }

  const ALLOWED_AI_SUBSITES = new Set<ServerAiFeedPost['subsite']>([
    'forum',
    'proud',
    'nightlife',
    'partners',
    'jobs',
    'stage',
    'ask',
    'tips',
    'meme',
    'sector51',
  ]);

  const AI_PERSONA_CRON_CATALOG: ReadonlyArray<{
    authorId: string;
    authorName: string;
    subsite: ServerAiFeedPost['subsite'];
    category: string;
    city: string;
    tags: string[];
    title: string;
    body: string;
    source: 'ai_worker_cron' | 'rss_localized';
  }> = [
    {
      authorId: 'sim-u01',
      authorName: 'תמר גולן',
      subsite: 'proud',
      category: 'אירועי גאווה ומסיבות',
      city: 'תל אביב-יפו',
      tags: ['גאווה', 'תל אביב', 'הופעות הקיץ'],
      title: 'ערב מוזיקה חיה ומפגש קהילת הגאווה בגן מאיר — מי בא/ה?',
      body: 'מתארגנת קבוצה חמה ונעימה של חברי chatfxp לשבת אחה״צ עם קפה קר והיכרות רגועה. כתבו בתגובות אם תרצו להצטרף!',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u02',
      authorName: 'עידו ברק',
      subsite: 'forum',
      category: 'טכנולוגיה וגיימינג',
      city: 'רמת גן',
      tags: ['NVDA ו-AI', 'GTA 6', 'טכנולוגיה'],
      title: 'השוואת מחירי כרטיסי מסך ו-AI מקומי בישראל — מה הכי משתלם עכשיו?',
      body: 'בדקתי מחירים ב-KSP ובאייבורי מול הזמנה מחו״ל. למי שמריץ מודלים מקומיים ומשחק ב-1440p — איזה סטאפ הכי מומלץ?',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u03',
      authorName: 'נועה לוי',
      subsite: 'partners',
      category: 'תאילנד והמזרח',
      city: 'חיפה',
      tags: ['טיסות לתאילנד', 'נוודות דיגיטלית', 'קופנגן'],
      title: 'שותפים ל-3 שבועות בתאילנד (בנגקוק + קופנגן) — יוצאים בחודש הבא',
      body: 'משלבת עבודה מרחוק בבקרים, חופים ושווקי אוכל בערבים. מי שכבר שם או סוגר כרטיס השבוע — בואו נתחבר!',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u04',
      authorName: 'אורי מזרחי',
      subsite: 'nightlife',
      category: 'ישראל · תל אביב והמרכז',
      city: 'תל אביב-יפו',
      tags: ['הופעות הקיץ', 'חיי לילה', 'אפרו-האוס'],
      title: 'ליין שקיעה וסט אפרו-האוס על הגג בחמישי — רשמים מהשבוע שעבר',
      body: 'סאונד מדויק, בלי דוחק בכניסה ואווירה מדהימה. אם בא לכם להצטרף לשולחן של הקהילה ב-22:00 תשאירו תגובה.',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u05',
      authorName: 'שירה כהן',
      subsite: 'jobs',
      category: 'משרה · חיילים וצעירים 18-21',
      city: 'ירושלים',
      tags: ['דרושים', 'ירושלים', 'הייטק'],
      title: '[מגייס] נציגי קהילה ותמיכה דיגיטלית בהיברידי — שכר שקוף מההתחלה',
      body: '3–4 משמרות גמישות בשבוע, מתאים מאוד לסטודנטים ומשוחררים טריים. הכשרה מלאה ובונוסים שקופים.',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u06',
      authorName: 'דניאל אשכנזי',
      subsite: 'sector51',
      category: 'רכב חשמלי EV וטעינה',
      city: 'הרצליה',
      tags: ['רכב חשמלי EV', 'חדשות אחרונות', 'אילת'],
      title: 'עדכון שטח: עמדות הטעינה המהירות הכי אמינות בדרך לאילת',
      body: 'נסיעה חלקה מהרצליה לאילת עם עצירה אחת של 18 דקות בערבה. ריכזתי כאן את העמדות שעבדו ב-150kW מלא.',
      source: 'rss_localized',
    },
    {
      authorId: 'sim-u07',
      authorName: 'מאיה פרץ',
      subsite: 'proud',
      category: 'ייעוץ ותמיכה אנונימית',
      city: 'חיפה',
      tags: ['גאווה', 'תמיכה', 'חיפה'],
      title: 'פינת פרגון פתוחה: ספרו על רגע טוב אחד שקרה לכם השבוע',
      body: 'לפעמים מספיק משפט אחד מחזק כדי לשנות למישהו את כל היום. מוזמנים לשתף שיר, הצלחה קטנה או תודה.',
      source: 'ai_worker_cron',
    },
    {
      authorId: 'sim-u08',
      authorName: 'יונתן שגב',
      subsite: 'ask',
      category: 'שאלות ודילמות',
      city: 'באר שבע',
      tags: ['חדשות אחרונות', 'סטודנטים', 'באר שבע'],
      title: 'דירת שותפים מול יחידת דיור לבד בשנה ב׳ — מה באמת עדיף?',
      body: 'ההפרש יוצא כ-1,600 ₪ בחודש, אבל תקופת המבחנים מתקרבת. מהניסיון שלכם — מה היה השדרוג הכי משמעותי?',
      source: 'rss_localized',
    },
  ];

  const aiWorkerFeedTable: ServerAiFeedPost[] = AI_PERSONA_CRON_CATALOG.map((tpl, idx) => ({
    id: `ai-worker-init-${idx + 1}`,
    subsite: tpl.subsite,
    category: tpl.category,
    title: tpl.title,
    body: tpl.body,
    authorId: tpl.authorId,
    authorName: tpl.authorName,
    authorAvatar: '',
    author_type: 'ai_worker',
    source: tpl.source,
    city: tpl.city,
    tags: tpl.tags,
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 11 + ((idx * 7) % 29),
    commentsCount: 2 + (idx % 5),
    isPublic: true,
    createdAt: new Date(Date.now() - (idx + 1) * 16 * 60_000).toISOString(),
  }));

  const hasValidHebrew = (text: string) => /[\u0590-\u05FF]{2,}/.test(text);

  const verifyCronSecret = (req: express.Request): boolean => {
    const secret = process.env.CLOUDFLARE_WORKER_SECRET?.trim() || '';
    if (!secret) return false;
    const auth = req.header('authorization') || '';
    const expected = `Bearer ${secret}`;
    const authBuf = Buffer.from(auth, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (authBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(authBuf, expectedBuf);
  };

  const RSS_DISCUSSION_PERSONAS: ReadonlyArray<{ authorId: string; authorName: string }> = [
    { authorId: 'sim-u01', authorName: 'תמר גולן' },
    { authorId: 'sim-u02', authorName: 'עידו ברק' },
    { authorId: 'sim-u03', authorName: 'נועה לוי' },
    { authorId: 'sim-u04', authorName: 'אורי מזרחי' },
    { authorId: 'sim-u05', authorName: 'שירה כהן' },
    { authorId: 'sim-u06', authorName: 'דניאל אשכנזי' },
    { authorId: 'sim-u07', authorName: 'מאיה פרץ' },
    { authorId: 'sim-u08', authorName: 'יונתן שגב' },
  ];

  const RSS_VERTICAL_CATEGORY_HE: Record<ServerAiFeedPost['subsite'], string> = {
    forum: 'חדשות ודיונים חמים',
    proud: 'אירועי גאווה וקהילה',
    nightlife: 'חיי לילה והופעות',
    partners: 'טיולים ושותפים',
    jobs: 'תעסוקה והייטק',
    stage: 'תרבות, מוזיקה ובמה',
    ask: 'שאלות מהשטח',
    tips: 'טיפים ומסורת',
    meme: 'רשת וטרנדים',
    sector51: 'רכב, טק ואנרגיה',
  };

  function convertRssArticleToVerticalPost(article: RssArticle, idx: number): ServerAiFeedPost {
    const subsite: ServerAiFeedPost['subsite'] =
      article.targetSubsite && ALLOWED_AI_SUBSITES.has(article.targetSubsite)
        ? article.targetSubsite
        : 'forum';
    const persona = RSS_DISCUSSION_PERSONAS[idx % RSS_DISCUSSION_PERSONAS.length];
    const city = article.detectedCity || detectIsraeliCityFromText(`${article.title} ${article.summary}`);
    const multiSourceNote =
      article.sourceCount && article.sourceCount > 1 && article.clusterSources?.length
        ? ` (סוקר ב-${article.sourceCount} מקורות: ${article.clusterSources.slice(0, 3).join(', ')})`
        : '';
    const promptLine = `מה דעתכם בקהילה? ${article.summary} · מקור: ${article.sourceName}${multiSourceNote} — ${article.link}`;

    return {
      id: `rss-spark-${article.sourceId}-${idx}-${Buffer.from(article.title.slice(0, 20)).toString('base64url').slice(0, 10)}`,
      subsite,
      category: RSS_VERTICAL_CATEGORY_HE[subsite] || article.categoryHe,
      title: `דיון חי: ${article.title}`.slice(0, 140),
      body: promptLine.slice(0, 1600),
      authorId: persona.authorId,
      authorName: persona.authorName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'rss_localized',
      city,
      tags: Array.from(
        new Set([
          article.categoryHe,
          city,
          article.sourceName.split(' · ')[0],
          'חדשות אחרונות',
        ]),
      ).slice(0, 5),
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 6 + ((idx * 5) % 19),
      commentsCount: 1 + (idx % 4),
      isPublic: true,
      createdAt: article.publishedAt || new Date().toISOString(),
    };
  }

  async function buildLocalizedRssDiscussionPosts(
    subsiteFilter?: string,
    maxCount = 12,
  ): Promise<{ posts: ServerAiFeedPost[]; liveSources: string[]; dedupedCount: number }> {
    try {
      const { items, liveSources, dedupedCount } = await fetchRssFeeds();
      const mapped = items
        .filter((a) => hasValidHebrew(a.title))
        .map((a, idx) => convertRssArticleToVerticalPost(a, idx));
      const filtered = subsiteFilter
        ? mapped.filter((p) => p.subsite === subsiteFilter)
        : mapped;
      return {
        posts: filtered.slice(0, maxCount),
        liveSources,
        dedupedCount,
      };
    } catch {
      return { posts: [], liveSources: [], dedupedCount: 0 };
    }
  }

  app.get('/api/rss/vertical-sparks', async (req, res) => {
    const subsiteParam = typeof req.query.subsite === 'string' ? req.query.subsite.trim().toLowerCase() : '';
    const limitParam = Math.min(30, Math.max(1, Number(req.query.limit) || 12));
    const { posts, liveSources, dedupedCount } = await buildLocalizedRssDiscussionPosts(
      subsiteParam || undefined,
      limitParam,
    );
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({
      ok: true,
      count: posts.length,
      liveSources,
      dedupedCount,
      posts,
    });
  });

  app.get('/api/feed/ai-workers', async (req, res) => {
    const subsiteParam = typeof req.query.subsite === 'string' ? req.query.subsite.trim().toLowerCase() : '';
    const limitParam = Math.min(50, Math.max(1, Number(req.query.limit) || 24));
    const { posts: rssSparks, liveSources, dedupedCount } = await buildLocalizedRssDiscussionPosts(
      subsiteParam || undefined,
      10,
    );

    const personaFiltered = subsiteParam
      ? aiWorkerFeedTable.filter((p) => p.subsite === subsiteParam)
      : aiWorkerFeedTable;

    // Interleave persona discussions + localized multi-publisher RSS discussion sparks
    const merged: ServerAiFeedPost[] = [];
    const seenIds = new Set<string>();
    const maxLen = Math.max(personaFiltered.length, rssSparks.length);
    for (let i = 0; i < maxLen && merged.length < limitParam; i++) {
      const pItem = personaFiltered[i];
      if (pItem && !seenIds.has(pItem.id)) {
        seenIds.add(pItem.id);
        merged.push(pItem);
      }
      const rItem = rssSparks[i];
      if (rItem && !seenIds.has(rItem.id) && merged.length < limitParam) {
        seenIds.add(rItem.id);
        merged.push(rItem);
      }
    }

    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json({
      ok: true,
      count: merged.length,
      rssLiveSources: liveSources,
      rssDedupedCount: dedupedCount,
      posts: merged,
    });
  });

  app.post('/api/cron/persona-feed', async (req, res) => {
    if (!verifyCronSecret(req)) {
      res.status(401).json({ ok: false, error: 'Unauthorized cron token' });
      return;
    }
    const body = (req.body || {}) as { count?: number; subsite?: string; includeRss?: boolean };
    const count = Math.min(3, Math.max(1, Number(body.count) || 1));
    const requestedSubsite =
      typeof body.subsite === 'string' && ALLOWED_AI_SUBSITES.has(body.subsite as ServerAiFeedPost['subsite'])
        ? (body.subsite as ServerAiFeedPost['subsite'])
        : null;

    const now = Date.now();
    const writtenPosts: ServerAiFeedPost[] = [];

    // Optionally seed 1 fresh localized multi-publisher RSS discussion spark directly into the feed table
    if (body.includeRss !== false) {
      const { posts: rssSparks } = await buildLocalizedRssDiscussionPosts(
        requestedSubsite || undefined,
        4,
      );
      const freshRss = rssSparks.find((sp) => !aiWorkerFeedTable.some((existing) => existing.title === sp.title));
      if (freshRss) {
        const stamped: ServerAiFeedPost = {
          ...freshRss,
          id: `ai-rss-cron-${now.toString(36)}`,
          createdAt: new Date(now).toISOString(),
        };
        aiWorkerFeedTable.unshift(stamped);
        writtenPosts.push(stamped);
      }
    }

    const pool = requestedSubsite
      ? AI_PERSONA_CRON_CATALOG.filter((item) => item.subsite === requestedSubsite)
      : AI_PERSONA_CRON_CATALOG;
    const effectivePool = pool.length > 0 ? pool : AI_PERSONA_CRON_CATALOG;

    for (let i = writtenPosts.length; i < count; i++) {
      const idx = (Math.floor(now / 1000) + aiWorkerFeedTable.length + i) % effectivePool.length;
      const tpl = effectivePool[idx];
      if (!hasValidHebrew(tpl.title) || !hasValidHebrew(tpl.body) || !hasValidHebrew(tpl.city)) {
        continue;
      }
      const nextPost: ServerAiFeedPost = {
        id: `ai-cron-${now.toString(36)}-${i}`,
        subsite: tpl.subsite,
        category: tpl.category,
        title: tpl.title,
        body: tpl.body,
        authorId: tpl.authorId,
        authorName: tpl.authorName,
        authorAvatar: '',
        author_type: 'ai_worker',
        source: 'ai_worker_cron',
        city: tpl.city,
        tags: tpl.tags,
        price: 0,
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
        likesCount: 2 + (i % 4),
        commentsCount: 0,
        isPublic: true,
        createdAt: new Date(now - i * 1000).toISOString(),
      };
      aiWorkerFeedTable.unshift(nextPost);
      writtenPosts.push(nextPost);
    }

    if (aiWorkerFeedTable.length > 60) {
      aiWorkerFeedTable.length = 60;
    }

    res.json({
      ok: true,
      written: writtenPosts.length,
      totalInFeed: aiWorkerFeedTable.length,
      posts: writtenPosts,
      freeTierBudget: { cronSchedule: '0 */2 * * *', maxPostsPerRun: 3 },
    });
  });

  app.post('/api/feed/ai-workers/ingest', (req, res) => {
    if (!verifyCronSecret(req)) {
      res.status(401).json({ ok: false, error: 'Unauthorized worker ingest token' });
      return;
    }
    const incoming = Array.isArray((req.body as { posts?: unknown[] })?.posts)
      ? ((req.body as { posts: unknown[] }).posts).slice(0, 5)
      : [];
    let accepted = 0;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      const subsite = String(r.subsite || '') as ServerAiFeedPost['subsite'];
      const title = String(r.title || '').trim().slice(0, 140);
      const body = String(r.body || '').trim().slice(0, 2000);
      const city = String(r.city || '').trim().slice(0, 60);
      const category = String(r.category || 'כללי').trim().slice(0, 48);
      if (!ALLOWED_AI_SUBSITES.has(subsite) || !hasValidHebrew(title) || !hasValidHebrew(body) || !hasValidHebrew(city)) {
        continue;
      }
      const post: ServerAiFeedPost = {
        id: String(r.id || `cf-ingest-${Date.now().toString(36)}-${accepted}`).slice(0, 80),
        subsite,
        category,
        title,
        body,
        authorId: String(r.authorId || 'sim-u01').slice(0, 64),
        authorName: String(r.authorName || 'חבר קהילה').slice(0, 60),
        authorAvatar: String(r.authorAvatar || '').slice(0, 300),
        author_type: 'ai_worker',
        source: r.source === 'rss_localized' ? 'rss_localized' : 'ai_worker_cron',
        city,
        tags: Array.isArray(r.tags) ? r.tags.map((t) => String(t).slice(0, 32)).slice(0, 6) : [],
        price: 0,
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
        likesCount: Math.max(0, Number(r.likesCount) || 1),
        commentsCount: Math.max(0, Number(r.commentsCount) || 0),
        isPublic: true,
        createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
      };
      if (!aiWorkerFeedTable.some((existing) => existing.id === post.id)) {
        aiWorkerFeedTable.unshift(post);
        accepted += 1;
      }
    }
    if (aiWorkerFeedTable.length > 60) {
      aiWorkerFeedTable.length = 60;
    }
    res.json({ ok: true, accepted, totalInFeed: aiWorkerFeedTable.length });
  });

  // ================= BROWSER PUSH NOTIFICATIONS SUBSCRIPTION & PREFERENCES API =================
  interface PushSubscriptionRecord {
    clientId: string;
    uid: string | null;
    endpoint: string | null;
    keys?: { p256dh: string; auth: string };
    prefs: {
      forumUpdates: boolean;
      chatMessages: boolean;
      directReplies: boolean;
    };
    updatedAt: string;
  }

  const pushSubscriptions = new Map<string, PushSubscriptionRecord>();
  const ALLOWED_PUSH_HOST_PATTERNS: readonly RegExp[] = [
    /^fcm\.googleapis\.com$/i,
    /^android\.googleapis\.com$/i,
    /^updates\.push\.services\.mozilla\.com$/i,
    /^web\.push\.apple\.com$/i,
    /^[a-z0-9-]+\.notify\.windows\.com$/i,
    /^[a-z0-9-]+\.push\.apple\.com$/i,
  ];

  function isValidWebPushEndpoint(raw: unknown): raw is string {
    if (typeof raw !== 'string' || raw.length < 16 || raw.length > 1024) return false;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      if (net.isIP(host) || host === 'localhost' || host.endsWith('.local')) return false;
      return ALLOWED_PUSH_HOST_PATTERNS.some((re) => re.test(host));
    } catch {
      return false;
    }
  }

  app.get('/api/push/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      vapidConfigured: false,
      supportedModes: ['in-app', 'browser-notification'],
      activeSubscribers: pushSubscriptions.size,
    });
  });

  app.post('/api/push/subscribe', async (req, res) => {
    const body = (req.body || {}) as {
      clientId?: string;
      subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | null;
      prefs?: { forumUpdates?: boolean; chatMessages?: boolean; directReplies?: boolean };
    };
    const clientId =
      typeof body.clientId === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(body.clientId)
        ? body.clientId
        : null;
    if (!clientId) {
      res.status(400).json({ ok: false, error: 'מזהה לקוח לא תקין.' });
      return;
    }

    let verifiedUid: string | null = null;
    const token = extractBearerToken(req);
    if (token) {
      try {
        const verified = await verifyFirebaseIdToken(token);
        verifiedUid = verified?.uid || null;
      } catch {
        verifiedUid = null;
      }
    }

    let endpoint: string | null = null;
    let keys: { p256dh: string; auth: string } | undefined;
    if (body.subscription && typeof body.subscription === 'object') {
      if (!isValidWebPushEndpoint(body.subscription.endpoint)) {
        res.status(400).json({ ok: false, error: 'כתובת Push endpoint אינה מאושרת.' });
        return;
      }
      endpoint = body.subscription.endpoint;
      const p256dh = String(body.subscription.keys?.p256dh || '').trim().slice(0, 200);
      const auth = String(body.subscription.keys?.auth || '').trim().slice(0, 120);
      if (p256dh && auth) {
        keys = { p256dh, auth };
      }
    }

    const record: PushSubscriptionRecord = {
      clientId,
      uid: verifiedUid,
      endpoint,
      keys,
      prefs: {
        forumUpdates: body.prefs?.forumUpdates !== false,
        chatMessages: body.prefs?.chatMessages !== false,
        directReplies: body.prefs?.directReplies !== false,
      },
      updatedAt: new Date().toISOString(),
    };

    pushSubscriptions.set(clientId, record);
    if (pushSubscriptions.size > 2000) {
      const oldestKey = pushSubscriptions.keys().next().value;
      if (oldestKey) pushSubscriptions.delete(oldestKey);
    }

    res.json({
      ok: true,
      subscribed: true,
      hasWebPushEndpoint: Boolean(endpoint),
      prefs: record.prefs,
      updatedAt: record.updatedAt,
    });
  });

  app.delete('/api/push/subscribe', (req, res) => {
    const clientId =
      typeof req.query.clientId === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(req.query.clientId)
        ? req.query.clientId
        : typeof (req.body as { clientId?: string })?.clientId === 'string' &&
            /^[a-zA-Z0-9_-]{8,80}$/.test((req.body as { clientId?: string }).clientId || '')
          ? (req.body as { clientId: string }).clientId
          : null;
    if (!clientId) {
      res.status(400).json({ ok: false, error: 'מזהה לקוח חסר.' });
      return;
    }
    const removed = pushSubscriptions.delete(clientId);
    res.json({ ok: true, removed });
  });

  app.post('/api/push/test', (req, res) => {
    const body = (req.body || {}) as { channel?: 'forum' | 'chat'; subsite?: string };
    const channel = body.channel === 'chat' ? 'chat' : 'forum';
    const payload =
      channel === 'chat'
        ? {
            title: 'הודעת צ׳אט חדשה ב-chatfxp',
            body: 'התראות הדחיפה לצ׳אט פעילות! הודעות חדשות יקפצו מיד גם כשהלשונית ברקע.',
            tag: 'chatfxp-push-test-chat',
            url: '/?openChat=1',
            kind: 'chat',
          }
        : {
            title: 'עדכון פורום חי ב-chatfxp',
            body: 'התראות הדחיפה לפורום פעילות! תקבלו עדכון מיידי על פוסטים ותגובות חדשות.',
            tag: 'chatfxp-push-test-forum',
            url: `/?subsite=${encodeURIComponent(typeof body.subsite === 'string' ? body.subsite.slice(0, 24) : 'forum')}`,
            kind: 'forum',
          };
    res.json({ ok: true, payload });
  });

  // ================= COMMUNITY SAFETY, REPORTS & ADMIN MODERATION REVIEW QUEUE =================
  type ModerationReason =
    | 'spam'
    | 'harassment'
    | 'hate_or_abuse'
    | 'scam_or_impersonation'
    | 'suspicious_link'
    | 'other';

  interface ServerModerationReport {
    id: string;
    targetType: 'post' | 'user' | 'comment';
    targetId: string;
    targetTitle: string;
    targetAuthorId: string;
    targetAuthorName: string;
    subsite: string;
    reason: ModerationReason;
    details: string;
    reporterUid: string | null;
    reporterName: string;
    status: 'pending' | 'removed' | 'dismissed' | 'author_blocked';
    createdAt: string;
    resolvedAt?: string;
    resolvedBy?: string;
  }

  const ALLOWED_MODERATION_REASONS = new Set<ModerationReason>([
    'spam',
    'harassment',
    'hate_or_abuse',
    'scam_or_impersonation',
    'suspicious_link',
    'other',
  ]);

  const ADMIN_MODERATION_EMAILS = new Set<string>([
    'karmakurastudio@gmail.com',
    ...(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  ]);

  const moderationStorePath =
    process.env.MODERATION_STORE_PATH?.trim() ||
    path.resolve(process.cwd(), 'data', 'moderation-store.json');

  interface PersistedModerationState {
    reports: ServerModerationReport[];
    removedPostIds: string[];
    suspendedAuthorIds: string[];
  }

  const loadModerationState = (): PersistedModerationState => {
    try {
      const raw = readFileSync(moderationStorePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedModerationState>;
      return {
        reports: Array.isArray(parsed.reports) ? parsed.reports.slice(0, 300) : [],
        removedPostIds: Array.isArray(parsed.removedPostIds) ? parsed.removedPostIds : [],
        suspendedAuthorIds: Array.isArray(parsed.suspendedAuthorIds) ? parsed.suspendedAuthorIds : [],
      };
    } catch {
      return { reports: [], removedPostIds: [], suspendedAuthorIds: [] };
    }
  };

  const initialModerationState = loadModerationState();
  const moderationReports: ServerModerationReport[] = initialModerationState.reports;
  const moderationRemovedPostIds = new Set<string>(initialModerationState.removedPostIds);
  const moderationSuspendedAuthorIds = new Set<string>(initialModerationState.suspendedAuthorIds);
  const reportRateLimitMap = new Map<string, { count: number; resetAt: number }>();

  const persistModerationState = async () => {
    try {
      const dir = path.dirname(moderationStorePath);
      await fs.mkdir(dir, { recursive: true });
      const tmpPath = `${moderationStorePath}.tmp`;
      const payload: PersistedModerationState = {
        reports: moderationReports.slice(0, 300),
        removedPostIds: Array.from(moderationRemovedPostIds),
        suspendedAuthorIds: Array.from(moderationSuspendedAuthorIds),
      };
      await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      await fs.rename(tmpPath, moderationStorePath);
    } catch {
      // keep running safely if filesystem is read-only
    }
  };

  async function verifyAdminModerationCaller(
    req: express.Request,
  ): Promise<{ uid: string; email: string } | null> {
    const token = extractBearerToken(req);
    if (!token) return null;
    try {
      const verified = await verifyFirebaseIdToken(token);
      const email = (verified?.email || '').trim().toLowerCase();
      if (!verified?.uid || !email || !ADMIN_MODERATION_EMAILS.has(email)) {
        return null;
      }
      return { uid: verified.uid, email };
    } catch {
      return null;
    }
  }

  app.get('/api/moderation/enforcements', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json({
      ok: true,
      removedPostIds: Array.from(moderationRemovedPostIds),
      suspendedAuthorIds: Array.from(moderationSuspendedAuthorIds),
    });
  });

  app.post('/api/moderation/reports', async (req, res) => {
    const ipKey = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    const bucket = reportRateLimitMap.get(ipKey);
    if (bucket && bucket.resetAt > now) {
      if (bucket.count >= 15) {
        res.status(429).json({ ok: false, error: 'נשלחו יותר מדי דיווחים בזמן קצר. נסה שוב בעוד מספר דקות.' });
        return;
      }
      bucket.count += 1;
    } else {
      reportRateLimitMap.set(ipKey, { count: 1, resetAt: now + 10 * 60_000 });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const targetType =
      body.targetType === 'user' || body.targetType === 'comment' ? body.targetType : 'post';
    const targetId = String(body.targetId || '').trim().slice(0, 120);
    const targetTitle = String(body.targetTitle || '').trim().slice(0, 180);
    const targetAuthorId = String(body.targetAuthorId || '').trim().slice(0, 120);
    const targetAuthorName = String(body.targetAuthorName || 'משתמש').trim().slice(0, 80);
    const subsite = String(body.subsite || 'forum').trim().slice(0, 32);
    const reason = ALLOWED_MODERATION_REASONS.has(body.reason as ModerationReason)
      ? (body.reason as ModerationReason)
      : 'other';
    const details = String(body.details || '').trim().slice(0, 600);
    const reporterName = String(body.reporterName || 'חבר קהילה').trim().slice(0, 80);

    if (!targetId || !targetTitle) {
      res.status(400).json({ ok: false, error: 'חסרים פרטי תוכן לדיווח.' });
      return;
    }

    let reporterUid: string | null = null;
    const token = extractBearerToken(req);
    if (token) {
      try {
        const verified = await verifyFirebaseIdToken(token);
        reporterUid = verified?.uid || null;
      } catch {
        reporterUid = null;
      }
    }

    const report: ServerModerationReport = {
      id: `rep-${now.toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      targetType,
      targetId,
      targetTitle,
      targetAuthorId,
      targetAuthorName,
      subsite,
      reason,
      details,
      reporterUid,
      reporterName,
      status: 'pending',
      createdAt: new Date(now).toISOString(),
    };

    moderationReports.unshift(report);
    if (moderationReports.length > 300) {
      moderationReports.length = 300;
    }
    await persistModerationState();

    res.status(201).json({
      ok: true,
      reportId: report.id,
      status: report.status,
    });
  });

  app.get('/api/moderation/reports', async (req, res) => {
    const admin = await verifyAdminModerationCaller(req);
    if (!admin) {
      res.status(403).json({ ok: false, error: 'גישת מנהל מאומתת נדרשת לצפייה בתור הדיווחים.' });
      return;
    }
    const sorted = [...moderationReports].sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      pendingCount: sorted.filter((r) => r.status === 'pending').length,
      total: sorted.length,
      removedPostIds: Array.from(moderationRemovedPostIds),
      suspendedAuthorIds: Array.from(moderationSuspendedAuthorIds),
      reports: sorted,
    });
  });

  app.patch('/api/moderation/reports/:id', async (req, res) => {
    const admin = await verifyAdminModerationCaller(req);
    if (!admin) {
      res.status(403).json({ ok: false, error: 'גישת מנהל מאומתת נדרשת לביצוע פעולת ניהול.' });
      return;
    }
    const reportId = String(req.params.id || '').trim();
    const report = moderationReports.find((r) => r.id === reportId);
    if (!report) {
      res.status(404).json({ ok: false, error: 'הדיווח לא נמצא.' });
      return;
    }
    const action = (req.body as { action?: string })?.action;
    if (action !== 'remove_post' && action !== 'dismiss' && action !== 'suspend_author') {
      res.status(400).json({ ok: false, error: 'פעולת ניהול לא תקינה.' });
      return;
    }

    if (action === 'remove_post') {
      report.status = 'removed';
      if (report.targetId) moderationRemovedPostIds.add(report.targetId);
    } else if (action === 'suspend_author') {
      report.status = 'author_blocked';
      if (report.targetId) moderationRemovedPostIds.add(report.targetId);
      if (report.targetAuthorId) moderationSuspendedAuthorIds.add(report.targetAuthorId);
    } else {
      report.status = 'dismissed';
    }
    report.resolvedAt = new Date().toISOString();
    report.resolvedBy = admin.email;
    await persistModerationState();

    res.json({
      ok: true,
      report,
      removedPostIds: Array.from(moderationRemovedPostIds),
      suspendedAuthorIds: Array.from(moderationSuspendedAuthorIds),
    });
  });

  // Autonomous Google Search Data Broker (Live News, Trends, Forecast, Markets & Dating Builder)
  registerGoogleDataBrokerRoutes(app);

  // First-Party Growth, Invites, Weekly Digest & Admin Metrics API
  registerGrowthRoutes(app, { requireAdminOrFounder: guards.requireAdminOrFounder });

  if (options.skipVite) {
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const template = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const html = injectHebrewSeoIntoHtml(template, req, resolveCanonicalOrigin(req));
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.status(200).send(html);
      } catch {
        res.status(200).send('<!doctype html><html lang="he" dir="rtl"><body>chatfxp.com</body></html>');
      }
    });
  } else if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ...(hmrDisabled ? { hmr: false, ws: false } : {}),
      },
      appType: 'custom',
    });
    if (hmrDisabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result?.code) {
            next();
            return;
          }
          const patched = result.code.replace(
            /createConnection:\s*\(\)\s*=>\s*new WebSocket\([^)]+\)/g,
            'createConnection: () => ({ readyState: 1, OPEN: 1, addEventListener() {}, send() {}, close() {} })',
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.status(200).send(patched);
        } catch {
          next();
        }
      });
    }
    app.use(vite.middlewares);
    const isKnownSpaPath = (pathname: string): boolean => {
      const p = pathname.toLowerCase();
      return (
        p === '/' ||
        p === '/index.html' ||
        p === '/forum' ||
        p === '/forum/' ||
        p === '/news' ||
        p === '/news/' ||
        p === '/nightlife' ||
        p === '/nightlife/' ||
        p === '/travel' ||
        p === '/travel/' ||
        p === '/shabbat' ||
        p === '/shabbat/' ||
        p.startsWith('/threads/') ||
        p === '/explore' ||
        p.startsWith('/explore/') ||
        p.startsWith('/admin') ||
        p.startsWith('/governance') ||
        p.startsWith('/my-data') ||
        p.startsWith('/settings') ||
        p.startsWith('/inbox') ||
        p.startsWith('/profile')
      );
    };
    const buildNotFoundHtml = () =>
      '<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>404 — הדף לא נמצא | chatfxp</title><meta name="robots" content="noindex, nofollow"/></head><body style="font-family:Heebo,sans-serif;background:#f6f8fb;color:#0f172a;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;text-align:center"><main style="max-width:440px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px"><h1 style="font-size:24px;margin:0 0 8px">404 — הדף לא נמצא</h1><p style="font-size:14px;color:#475569;margin:0 0 20px">הקישור שחיפשת הוסר או שאינו קיים באתר chatfxp.com.</p><a href="/" style="display:inline-block;background:#0f5e43;color:#fff;text-decoration:none;font-weight:700;padding:10px 20px;border-radius:12px">חזרה לעמוד הראשי</a></main></body></html>';

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (!isKnownSpaPath(req.path)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.status(404).send(buildNotFoundHtml());
        return;
      }
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const seoTemplate = injectHebrewSeoIntoHtml(rawTemplate, req, resolveCanonicalOrigin(req));
        const transformed = await vite.transformIndexHtml(req.originalUrl, seoTemplate);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.status(200).send(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const prodTemplate = await fs.readFile(path.join(distPath, 'index.html'), 'utf8');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );
    app.use(
      '/src/assets',
      express.static(path.join(distPath, 'src', 'assets'), {
        maxAge: '30d',
      }),
    );
    app.use(express.static(distPath, { maxAge: '10m', index: false }));
    const isKnownSpaPath = (pathname: string): boolean => {
      const p = pathname.toLowerCase();
      return (
        p === '/' ||
        p === '/index.html' ||
        p === '/forum' ||
        p === '/forum/' ||
        p === '/news' ||
        p === '/news/' ||
        p === '/nightlife' ||
        p === '/nightlife/' ||
        p === '/travel' ||
        p === '/travel/' ||
        p === '/shabbat' ||
        p === '/shabbat/' ||
        p.startsWith('/threads/') ||
        p === '/explore' ||
        p.startsWith('/explore/') ||
        p.startsWith('/admin') ||
        p.startsWith('/governance') ||
        p.startsWith('/my-data') ||
        p.startsWith('/settings') ||
        p.startsWith('/inbox') ||
        p.startsWith('/profile')
      );
    };
    const buildNotFoundHtml = () =>
      '<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>404 — הדף לא נמצא | chatfxp</title><meta name="robots" content="noindex, nofollow"/></head><body style="font-family:Heebo,sans-serif;background:#f6f8fb;color:#0f172a;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;text-align:center"><main style="max-width:440px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px"><h1 style="font-size:24px;margin:0 0 8px">404 — הדף לא נמצא</h1><p style="font-size:14px;color:#475569;margin:0 0 20px">הקישור שחיפשת הוסר או שאינו קיים באתר chatfxp.com.</p><a href="/" style="display:inline-block;background:#0f5e43;color:#fff;text-decoration:none;font-weight:700;padding:10px 20px;border-radius:12px">חזרה לעמוד הראשי</a></main></body></html>';

    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (!isKnownSpaPath(req.path)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.status(404).send(buildNotFoundHtml());
        return;
      }
      const html = injectHebrewSeoIntoHtml(prodTemplate, req, resolveCanonicalOrigin(req));
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(html);
    });
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`chatfxp.com listening on http://0.0.0.0:${PORT}`);
  });
}

const isDirectEntry =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  startServer();
}
