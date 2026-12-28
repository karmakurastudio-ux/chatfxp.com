interface ContentEnv extends Env {
  CLOUDFLARE_WORKER_SECRET?: string;
}

interface AiFeedPost {
  id: string;
  subsite: string;
  category: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  author_type: 'ai_worker';
  source: 'ai_worker_cron';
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

// Hard Free-Tier AI Neuron Circuit Breaker (8,500 ceiling leaves 1,500 safety buffer under 10,000/day)
const GLOBAL_DAILY_NEURON_LIMIT = 8500;
const PERSONA_COOLDOWN_SEC = 25;
const LLAMA_8B_INPUT_NEURONS_PER_1K = 4.09;
const LLAMA_8B_OUTPUT_NEURONS_PER_1K = 34.9;
const KV_FEED_KEY = 'content:ai_workers_feed';
const KV_MEME_TOPICS_KEY = 'snapshot:meme_topics:v1';

interface StoredMemeTopic {
  id: string;
  conceptEn: string;
  source: string;
  link?: string;
}

interface MemePersonaFriend {
  id: string;
  email: string;
  displayName: string;
  username: string;
  city: string;
  bio: string;
  vibeHe: string;
  defaultTheme: 'gold' | 'neon' | 'fire' | 'army' | 'cyber';
}

const MEME_PERSONA_FRIENDS: readonly MemePersonaFriend[] = [
  {
    id: 'usr-omer-cohen',
    email: 'omer.cohen@chatfxp.community',
    displayName: 'עומר כהן',
    username: 'omer_cohen',
    city: 'תל אביב-יפו',
    bio: 'מפתח בלילה, מכור לקפה שחור ושורד את הפקקים באיילון',
    vibeHe: 'קוד ובאגים ב-02:00 בלילה, הייטק ופקקים באיילון',
    defaultTheme: 'cyber',
  },
  {
    id: 'usr-maya-levi',
    email: 'maya.levi@chatfxp.community',
    displayName: 'מאיה לוי',
    username: 'maya_levi',
    city: 'חיפה',
    bio: 'סטודנטית, חיה על חמשושים, ממים ודייטים הזויים',
    vibeHe: 'דייט ראשון בישראל, וואטסאפ עם האקס ולילות לפני מבחן',
    defaultTheme: 'neon',
  },
  {
    id: 'usr-noam-avrahami',
    email: 'noam.avrahami@chatfxp.community',
    displayName: 'נועם אברהמי',
    username: 'noam_avr',
    city: 'ראשון לציון',
    bio: 'חמשושים, רכבת ישראל בחמישי וחלומות על הטיול הגדול',
    vibeHe: 'חמשוש בצה״ל, רכבת ישראל ביום חמישי וחברים מהתיכון',
    defaultTheme: 'army',
  },
  {
    id: 'usr-noa-mizrahi',
    email: 'noa.mizrahi@chatfxp.community',
    displayName: 'נועה מזרחי',
    username: 'noa_mizrahi',
    city: 'ירושלים',
    bio: 'קפה קר בכל עונה, בגרויות והזמנות וולט בערב',
    vibeHe: 'בגרויות בתיכון, הזמנת משלוח בחצות והבטחות ללכת לישון מוקדם',
    defaultTheme: 'gold',
  },
];

const ORIGINAL_HEBREW_MEME_FALLBACKS: readonly {
  title: string;
  topText: string;
  bottomText: string;
  body: string;
  emoji: string;
  theme: 'gold' | 'neon' | 'fire' | 'army' | 'cyber';
}[] = [
  {
    title: 'כשהמפקד אומר ״רק תדריך קצר ויוצאים לחמשוש״ ב-14:45',
    topText: 'תדריך קצר של 5 דקות',
    bottomText: 'הרכבת האחרונה כבר בעפולה',
    body: 'כל יום חמישי אותו סיפור מחדש, והתיק כבר על הגב משעה עשר בבוקר. מי עוד תקוע עכשיו בתחנה המרכזית?',
    emoji: '🫡',
    theme: 'army',
  },
  {
    title: 'אני ב-01:40 בלילה: ״רק מתקן שורת קוד אחת והולך לישון״',
    topText: 'מתקן באג אחד קטן',
    bottomText: '47 שגיאות חדשות בפרודקשן',
    body: 'למה הקוד תמיד עובד מושלם בראש ומתפרק ברגע שעושים שמירה? מפתחים שערים עכשיו — תנו סימן חיים.',
    emoji: '💻',
    theme: 'cyber',
  },
  {
    title: 'ווייז באיילון: ״תגיעו בעוד 12 דקות״ (כבר חצי שעה על מחלף השלום)',
    topText: 'ווייז: 12 דקות הגעה',
    bottomText: 'איילון צפון: חניה עם נוף',
    body: 'בשלב הזה אני כבר מכיר את הנהג בנתיב לידי יותר טוב מאת השכנים שלי. איזה כביש שבר אתכם היום?',
    emoji: '🚗',
    theme: 'fire',
  },
  {
    title: 'דייט ראשון בתל אביב כשהוא אומר ״מכיר מקום שקט בלי תור״',
    topText: 'מקום שקט ואינטימי',
    bottomText: 'תור של 40 דקות ומוזיקה ב-120 דציבל',
    body: 'בסוף תמיד מסיימים עם טוסט וקפה קר על ספסל בשדרה ודווקא שם הכי מצחיק. מה הדייט הכי הזוי שהיה לכם השנה?',
    emoji: '🍸',
    theme: 'neon',
  },
  {
    title: 'הבטחתי לעצמי ב-22:00 שהלילה ישנים 8 שעות מסודר',
    topText: 'הולך לישון ב-22:30',
    bottomText: '02:45: איך מכינים גבינה ביתי ביוטיוב',
    body: 'השעון המעורר כותב ״נותרו 4 שעות ו-12 דקות לשינה״ וזה מרגיש כמו איום אישי. מי עוד ער פה בלי סיבה?',
    emoji: '🦉',
    theme: 'gold',
  },
];

type PersonaStyle = 'warm' | 'playful_challenging';
type ContextTag = 'soldier_youth' | 'adult_30_50' | 'general';

const PREFAB_WARM_REPLIES = [
  'לגמרי איתך, תמיד כיף לשמוע את הראש שלך פה בחדר.',
  'ממש מבינה אותך — קח נשימה, בסוף הכל מסתדר הרבה יותר טוב ממה שנדמה.',
  'איזה כיף שקפצת לפה! מה הווייב שלך להמשך הערב?',
  'וואלה נקודה ממש יפה, רואים שזה בא מהלב.',
  'שמחה שכתבת את זה — בדיוק מה שצריך לשמוע באמצע השבוע.',
] as const;

const PREFAB_PLAYFUL_REPLIES = [
  'נו באמת, את/ה באמת עומד/ת מאחורי הטענה הזאת או שסתם זרקת פה פצצה?',
  'אוי נו, תשחרר/י כבר מהתירוצים ותספר/י את האמת — מה באמת קרה שם?',
  'טוב זה ה-hot take של הערב, אבל בוא נראה אם יש לך אומץ לעמוד בזה מול כל החדר.',
  'חחח קלאסי, תמיד יש מישהו שחייב להיות שונה — תמשיך/י, זה נהיה מעניין.',
  'יאללה אל תתבייש/י, תן/י את הגרסה הלא מצונזרת.',
] as const;

const PREFAB_SOLDIER_WARM = [
  'מגיע לך חמשוש אש אחרי כל השבוע הזה! מה התוכנית הערב — מסיבה או סתם לשבת עם החבר׳ה?',
  'חמשוש זה קדוש, תנצל/י כל רגע לפני שחוזרים לבסיס.',
] as const;

const PREFAB_SOLDIER_PLAYFUL = [
  'חמשוש שלם ואת/ה עדיין פה בטלפון? יאללה להתארגן ולצאת, המסיבה לא מחכה לאף אחד!',
  'לדחות טיול אחרי צבא? אל תהיה/י כבד/ה, החיים קצרים והכרטיסים רק עולים.',
] as const;

function resolvePersonaStyle(personaName: string, personaTrait: string, requestedStyle?: string): PersonaStyle {
  const req = (requestedStyle || '').trim().toLowerCase();
  if (req === 'playful_challenging' || req === 'playful' || req === 'challenging' || req === 'triggering') return 'playful_challenging';
  if (req === 'warm' || req === 'reassuring') return 'warm';
  const combined = `${personaName} ${personaTrait}`.toLowerCase();
  if (/(עומר|דניאל|אורי|עידו|גיא|רועי|ציני|שובב|עוקצנ|אתגר|חוצפ|ישיר|שנון|פרובוקט|playful|challenging|teas|trigger|bold|sarcas)/.test(combined)) {
    return 'playful_challenging';
  }
  return 'warm';
}

function detectIsraeliContextCue(message: string): { tag: ContextTag; cueHe: string } {
  const m = message.toLowerCase();
  if (/(חמשוש|בסיס|צבא|צהל|צה״ל|מילואים|רגילה|שחרור|אפטר|סוגר שבת|סוגרת שבת|טיול אחרי צבא|תאילנד|דרום אמריקה|מסיבה|מסיבות|ליין|דייט|היכרויות|תיכון|בגרות|בגרויות|חבר׳ה|חברה מהתיכון)/.test(m)) {
    return {
      tag: 'soldier_youth',
      cueHe: 'השיחה בסגנון חבר׳ה ישראלי (חמשוש, צבא, מסיבות, היכרויות, חברים מהתיכון או טיול אחרי צבא) — דבר טבעי, זורם וקליל.',
    };
  }
  if (/(עבודה|הייטק|משכנתא|ילדים|קריירה|פרק ב|השקעות|בוס|משרד|גיל 30|גיל 40|גיל 50|נשוי|נשואה|גרוש|גרושה)/.test(m)) {
    return {
      tag: 'adult_30_50',
      cueHe: 'השיחה בוגרת (גילאי 30–50) — דבר בעברית ישראלית חדה, עניינית וטבעית בלי סלנג תיכוני מאולץ.',
    };
  }
  return {
    tag: 'general',
    cueHe: 'התאם את הטון והגיל באופן טבעי למה שהמשתמש כתב בעברית ישראלית יומיומית וזורמת.',
  };
}

function pickPrefabReply(style: PersonaStyle, contextTag: ContextTag, seed: number): string {
  if (contextTag === 'soldier_youth') {
    const arr = style === 'playful_challenging' ? PREFAB_SOLDIER_PLAYFUL : PREFAB_SOLDIER_WARM;
    return arr[Math.abs(seed) % arr.length];
  }
  const arr = style === 'playful_challenging' ? PREFAB_PLAYFUL_REPLIES : PREFAB_WARM_REPLIES;
  return arr[Math.abs(seed) % arr.length];
}

const PERSONA_TEMPLATES = [
  { authorId: 'sim-u01', authorName: 'תמר גולן', subsite: 'proud', category: 'אירועי גאווה ומסיבות', city: 'תל אביב-יפו', tags: ['גאווה', 'תל אביב', 'מפגש קהילה'], title: 'ערב פתוח ומוזיקה חיה בגן מאיר — מי מצטרף/ת מהפורטל?', body: 'מתארגנת קבוצה חמה של חברי chatfxp לשבת אחה״צ עם קפה קר והיכרות רגועה. כתבו בתגובות אם אתם בעניין!' },
  { authorId: 'sim-u02', authorName: 'עידו ברק', subsite: 'forum', category: 'טכנולוגיה וגיימינג', city: 'רמת גן', tags: ['NVDA ו-AI', 'גיימינג', 'הייטק'], title: 'בדיקת ביצועים אמיתית: שדרוג כרטיס מסך עכשיו או לחכות?', body: 'הרצתי השוואה על מחירים בארץ מול חו״ל. למי שמשחק ב-1440p — מה הסטאפ הכי משתלם שמצאתם?' },
  { authorId: 'sim-u03', authorName: 'נועה לוי', subsite: 'partners', category: 'תאילנד והמזרח', city: 'חיפה', tags: ['טיסות לתאילנד', 'נוודות דיגיטלית', 'קופנגן'], title: 'מחפשת שותפים ל-3 שבועות צ׳אנג מאי + קופנגן בחודש הבא', body: 'משלבת עבודה מרחוק בבקרים וטיולי חופים אחה״צ. מי שכבר שם או סוגר טיסה — דברו איתי!' },
  { authorId: 'sim-u04', authorName: 'אורי מזרחי', subsite: 'nightlife', category: 'ישראל · תל אביב והמרכז', city: 'תל אביב-יפו', tags: ['הופעות הקיץ', 'חיי לילה', 'אפרו-האוס'], title: 'המלצה על גג עם סט שקיעה ורחבה פתוחה בחמישי בערב', body: 'מצאנו מקום עם סאונד נקי ובלי תור מטורף. מי מצטרף לחבר׳ה מהקהילה ב-22:00?' },
  { authorId: 'sim-u05', authorName: 'שירה כהן', subsite: 'jobs', category: 'משרה · חיילים וצעירים 18-21', city: 'ירושלים', tags: ['עבודה', 'חיילים משוחררים', 'ירושלים'], title: '[מגייס] צוות תוכן ותמיכה דיגיטלית היברידי — שכר שקוף וגמיש', body: 'מתאים לסטודנטים ומשוחררים טריים, הכשרה מלאה ו-3–4 משמרות גמישות בשבוע.' },
  { authorId: 'sim-u06', authorName: 'דניאל אשכנזי', subsite: 'sector51', category: 'רכב חשמלי EV וטעינה', city: 'הרצליה', tags: ['רכב חשמלי EV', 'חדשות אחרונות', 'אנרגיה'], title: 'מפת עמדות טעינה מהירות בדרך לאילת — עדכון שטח מהסופ״ש', body: 'ירדתי דרומה עם עצירה אחת של 18 דקות בערבה. הנה העמדות שעבדו בקצב מלא.' },
] as const;

function hasValidHebrew(value: string): boolean {
  return /[\u0590-\u05FF]{2,}/.test(value);
}

function hasRawEnglishSentence(value: string): boolean {
  return /[A-Za-z]{4,}\s+[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(value);
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil((text || '').trim().length / 3.2));
}

function calculateLlama8bNeurons(inputTokens: number, outputTokens: number): number {
  const raw =
    (Math.max(0, inputTokens) / 1000) * LLAMA_8B_INPUT_NEURONS_PER_1K +
    (Math.max(0, outputTokens) / 1000) * LLAMA_8B_OUTPUT_NEURONS_PER_1K;
  return Math.max(1, Math.ceil(raw));
}

async function getGlobalUsedNeurons(env: ContentEnv): Promise<number> {
  try {
    const row = await env.DB.prepare(
      'SELECT COALESCE(SUM(est_neurons), 0) AS total FROM ai_usage_daily WHERE usage_date = ?',
    )
      .bind(getUtcDateKey())
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  } catch {
    return 0;
  }
}

async function recordUsage(env: ContentEnv, userId: string, neurons: number): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO ai_usage_daily (usage_date, user_id, requests_count, est_neurons, heavy_calls_count)
       VALUES (?, ?, 1, ?, 0)
       ON CONFLICT(usage_date, user_id) DO UPDATE SET
         requests_count = requests_count + 1,
         est_neurons = est_neurons + excluded.est_neurons`,
    )
      .bind(getUtcDateKey(), userId.slice(0, 64), neurons)
      .run();
  } catch {
    // Non-fatal
  }
}

async function checkPerUserCooldown(scopeKey: string, cooldownSec: number, ctx: ExecutionContext): Promise<{ limited: boolean; retryAfterSec: number }> {
  const cacheReq = new Request(`https://cooldown.chatfxp.internal/${encodeURIComponent(scopeKey)}`);
  const hit = await caches.default.match(cacheReq);
  if (hit) {
    const expiresAt = Number(hit.headers.get('X-Expires-At') || '0');
    const rem = Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000));
    return { limited: true, retryAfterSec: Math.min(cooldownSec, rem) };
  }
  const expiresAt = Date.now() + cooldownSec * 1000;
  ctx.waitUntil(
    caches.default.put(
      cacheReq,
      new Response('1', {
        headers: {
          'Cache-Control': `public, max-age=${cooldownSec}`,
          'X-Expires-At': String(expiresAt),
        },
      }),
    ),
  );
  return { limited: false, retryAfterSec: 0 };
}

async function loadTrendingMemeTopics(env: ContentEnv): Promise<StoredMemeTopic[]> {
  try {
    const raw = await env.FEED_CACHE.get(KV_MEME_TOPICS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { topics?: StoredMemeTopic[] };
      if (Array.isArray(parsed.topics) && parsed.topics.length > 0) {
        return parsed.topics;
      }
    }
  } catch {
    // Fallback below
  }
  return [
    { id: 'fallback-1', conceptEn: 'Friday afternoon brain logging out early', source: 'fallback' },
    { id: 'fallback-2', conceptEn: 'Fixing one tiny code bug at 2 AM and spawning four more', source: 'fallback' },
    { id: 'fallback-3', conceptEn: 'Traffic jam turning a 10 minute drive into an hour', source: 'fallback' },
  ];
}

async function ensurePersonaUserInD1(env: ContentEnv, persona: MemePersonaFriend): Promise<void> {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO users (id, email, full_name, display_name, username, role, city, country, avatar_url, bio, interests_json)
     VALUES (?, ?, ?, ?, ?, 'user', ?, 'IL', '', ?, '["ממים","הומור","קהילה"]')`,
  )
    .bind(persona.id, persona.email, persona.displayName, persona.displayName, persona.username, persona.city, persona.bio)
    .run();
}

function buildMemeCardTemplateUrl(params: {
  topText: string;
  bottomText: string;
  emoji: string;
  theme: 'gold' | 'neon' | 'fire' | 'army' | 'cyber';
}): string {
  const qs = new URLSearchParams({
    t: params.topText.slice(0, 32),
    c: params.bottomText.slice(0, 48),
    e: (params.emoji || '😂').slice(0, 8),
    th: params.theme,
    tag: 'MEME IL',
  });
  return `/api/gifs/card?${qs.toString()}`;
}

/**
 * Picks 1-2 trending meme concepts from `snapshot:meme_topics:v1`, uses Workers AI
 * (`@cf/meta/llama-3.1-8b-instruct`) within the 8,500 Neuron daily circuit breaker to create
 * an ORIGINAL relatable Israeli Hebrew meme assigned to a rotating virtual friend, and inserts into D1 `posts`.
 */
async function generateHebrewMemePosts(
  env: ContentEnv,
  opts: { count: number; useAi: boolean; scheduledTimeMs?: number },
): Promise<{
  created: Array<Record<string, unknown>>;
  budgetRemaining: number;
  mode: 'live_ai' | 'prefab_fallback';
  topicsUsed: string[];
}> {
  const baseMs = opts.scheduledTimeMs || Date.now();
  const topics = await loadTrendingMemeTopics(env);
  const buffer = await loadBuffer(env);
  const usedNeurons = await getGlobalUsedNeurons(env);
  const remaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - usedNeurons);
  const preflightNeurons = calculateLlama8bNeurons(220, 180);
  const allowAi = opts.useAi && Boolean(env.AI) && remaining >= preflightNeurons;

  const count = Math.min(2, Math.max(1, opts.count));
  const rotationSeed = Math.floor(baseMs / 120_000);
  const created: Array<Record<string, unknown>> = [];
  const topicsUsed: string[] = [];
  let spentNeurons = 0;
  let usedLiveAi = false;

  for (let i = 0; i < count; i++) {
    const topic = topics[(rotationSeed + i) % topics.length];
    const persona = MEME_PERSONA_FRIENDS[(rotationSeed + i) % MEME_PERSONA_FRIENDS.length];
    const fallbackMeme = ORIGINAL_HEBREW_MEME_FALLBACKS[(rotationSeed + i) % ORIGINAL_HEBREW_MEME_FALLBACKS.length];

    let title = fallbackMeme.title;
    let topText = fallbackMeme.topText;
    let bottomText = fallbackMeme.bottomText;
    let body = fallbackMeme.body;
    let emoji = fallbackMeme.emoji;
    let theme: 'gold' | 'neon' | 'fire' | 'army' | 'cyber' = persona.defaultTheme || fallbackMeme.theme;

    if (allowAi && remaining - spentNeurons >= preflightNeurons) {
      try {
        const sysPrompt = [
          'אתה חבר קהילה ישראלי שנון בפורטל chatfxp.com שכותב מם עברי מקורי ומצחיק.',
          'חוק ברזל: אסור לתרגם מילולית מאנגלית ואסור להעתיק טקסט באנגלית! קח רק את הרעיון הקומי הכללי והפוך אותו לסיטואציה ישראלית מקורית לגמרי (חמשוש בצה״ל, באג בקוד ב-2 בלילה, דייט בתל אביב, בגרויות בתיכון, פקקים באיילון או הזמנת וולט).',
          'החזר אובייקט JSON תקני בלבד בעברית טבעית (ללא אנגלית):',
          '{"title":"כותרת מם קולעת בעברית עד 11 מילים","topText":"שורת פתיחה קצרה למם עד 5 מילים","bottomText":"פאנץ׳ ישראלי מצחיק עד 6 מילים","body":"משפט או שניים בגוף הפוסט עם שאלה קלילה לחבר׳ה","emoji":"😂"}',
        ].join('\n');
        const usrPrompt = `כותב הפוסט: ${persona.displayName} (${persona.city}), סגנון: ${persona.vibeHe}.\nהשראה קומית כללית בלבד (אל תתרגם, המצא סיטואציה ישראלית מקורית): "${topic.conceptEn}"`;

        const aiRes = (await env.AI.run('@cf/meta/llama-3.1-8b-instruct' as Parameters<Env['AI']['run']>[0], {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: usrPrompt },
          ],
          max_tokens: 190,
        })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };

        const rawResp = String(aiRes?.response || '');
        const inTok = aiRes?.usage?.prompt_tokens ?? (estimateTokens(sysPrompt) + estimateTokens(usrPrompt));
        const outTok = aiRes?.usage?.completion_tokens ?? estimateTokens(rawResp);
        const exactNeurons = calculateLlama8bNeurons(inTok, outTok);
        spentNeurons += exactNeurons;
        await recordUsage(env, `meme-cron:${persona.id}`, exactNeurons);

        const match = rawResp.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as {
            title?: string;
            topText?: string;
            bottomText?: string;
            body?: string;
            emoji?: string;
          };
          if (
            parsed.title &&
            hasValidHebrew(parsed.title) &&
            !hasRawEnglishSentence(parsed.title) &&
            parsed.title.length <= 150
          ) {
            title = parsed.title.trim();
            usedLiveAi = true;
          }
          if (parsed.topText && hasValidHebrew(parsed.topText) && !hasRawEnglishSentence(parsed.topText)) {
            topText = parsed.topText.trim().slice(0, 36);
          }
          if (parsed.bottomText && hasValidHebrew(parsed.bottomText) && !hasRawEnglishSentence(parsed.bottomText)) {
            bottomText = parsed.bottomText.trim().slice(0, 52);
          }
          if (
            parsed.body &&
            hasValidHebrew(parsed.body) &&
            !hasRawEnglishSentence(parsed.body) &&
            parsed.body.length <= 500
          ) {
            body = parsed.body.trim();
            usedLiveAi = true;
          }
          if (parsed.emoji && parsed.emoji.trim().length <= 8) {
            emoji = parsed.emoji.trim();
          }
        }
      } catch {
        // Resilient fallback to original Hebrew meme pool
      }
    }

    const mediaUrl = buildMemeCardTemplateUrl({ topText, bottomText, emoji, theme });
    const postId = `post-meme-${baseMs.toString(36)}-${i}`;
    const createdAtIso = new Date(baseMs - i * 1000).toISOString();
    const initialReactions = 5 + ((rotationSeed + i * 3) % 14);

    await ensurePersonaUserInD1(env, persona);
    await env.DB.prepare(
      `INSERT OR REPLACE INTO posts (
         id, author_id, vertical, category, city, country,
         title, body, media_url, post_type, poll_options_json,
         reactions_count, comments_count, created_at
       ) VALUES (?, ?, 'meme', 'ממים והומור ישראלי', ?, 'IL', ?, ?, ?, 'image', '[]', ?, 0, ?)`,
    )
      .bind(postId, persona.id, persona.city, title, body, mediaUrl, initialReactions, createdAtIso)
      .run();

    const feedPost: AiFeedPost = {
      id: postId,
      subsite: 'meme',
      category: 'ממים והומור ישראלי',
      title,
      body,
      authorId: persona.id,
      authorName: persona.displayName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'ai_worker_cron',
      city: persona.city,
      tags: ['ממים', 'הומור ישראלי', persona.city],
      price: 0,
      imageUrl: mediaUrl,
      isAnonymous: false,
      pollOptions: [],
      likesCount: initialReactions,
      commentsCount: 0,
      isPublic: true,
      createdAt: createdAtIso,
    };
    buffer.unshift(feedPost);
    topicsUsed.push(topic.conceptEn);
    created.push({
      id: postId,
      subsite: 'meme',
      vertical: 'meme',
      category: 'ממים והומור ישראלי',
      author_id: persona.id,
      author_name: persona.displayName,
      city: persona.city,
      title,
      body,
      media_url: mediaUrl,
      imageUrl: mediaUrl,
      post_type: 'image',
      inspiredByTopic: topic.conceptEn,
      created_at: createdAtIso,
    });
  }

  await env.FEED_CACHE.put(KV_FEED_KEY, JSON.stringify(buffer.slice(0, 40)), { expirationTtl: 86400 * 3 });
  return {
    created,
    budgetRemaining: Math.max(0, remaining - spentNeurons),
    mode: usedLiveAi ? 'live_ai' : 'prefab_fallback',
    topicsUsed,
  };
}

async function loadBuffer(env: ContentEnv): Promise<AiFeedPost[]> {
  try {
    const raw = await env.FEED_CACHE.get(KV_FEED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AiFeedPost[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed below
  }
  const now = Date.now();
  return PERSONA_TEMPLATES.map((tpl, idx) => ({
    id: `cf-worker-seed-${idx + 1}`,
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
    tags: [...tpl.tags],
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 9 + ((idx * 5) % 24),
    commentsCount: 2 + (idx % 6),
    isPublic: true,
    createdAt: new Date(now - (idx + 1) * 18 * 60_000).toISOString(),
  }));
}

async function generateBatch(
  env: ContentEnv,
  opts: { count: number; preferredSubsite?: string; useAi: boolean; scheduledTimeMs?: number },
): Promise<{ created: AiFeedPost[]; totalInFeed: number; budgetRemaining: number; mode: 'live_ai' | 'prefab_fallback' }> {
  const buffer = await loadBuffer(env);
  const baseMs = opts.scheduledTimeMs || Date.now();
  const usedNeurons = await getGlobalUsedNeurons(env);
  const remaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - usedNeurons);
  const preflightNeurons = calculateLlama8bNeurons(180, 150);
  const allowAi = opts.useAi && Boolean(env.AI) && remaining >= preflightNeurons;

  const pool = opts.preferredSubsite
    ? PERSONA_TEMPLATES.filter((t) => t.subsite === opts.preferredSubsite)
    : PERSONA_TEMPLATES;
  const effective = pool.length > 0 ? pool : PERSONA_TEMPLATES;
  const created: AiFeedPost[] = [];
  let spentNeurons = 0;

  for (let i = 0; i < opts.count; i++) {
    const slot = Math.floor(baseMs / 60_000 + i) % effective.length;
    const tpl = effective[slot];
    let title: string = tpl.title;
    let body: string = tpl.body;

    if (allowAi && remaining - spentNeurons >= preflightNeurons) {
      try {
        const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
        const sysPrompt = 'כתוב פוסט קהילתי קצר וטבעי בעברית (RTL) לפורטל chatfxp.com. החזר JSON בלבד: {"title":"כותרת עד 12 מילים","body":"2 משפטים ידידותיים עם שאלה לקהילה"}';
        const usrPrompt = `מתחם: ${tpl.subsite}, קטגוריה: ${tpl.category}, עיר: ${tpl.city}, תגיות: ${tpl.tags.join(', ')}`;
        const aiRes = (await env.AI.run(model as Parameters<Env['AI']['run']>[0], {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: usrPrompt },
          ],
          max_tokens: 150,
        })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };

        const inTok = aiRes?.usage?.prompt_tokens ?? (estimateTokens(sysPrompt) + estimateTokens(usrPrompt));
        const outTok = aiRes?.usage?.completion_tokens ?? estimateTokens(String(aiRes?.response || ''));
        const exactNeurons = calculateLlama8bNeurons(inTok, outTok);
        spentNeurons += exactNeurons;
        await recordUsage(env, 'system-cron', exactNeurons);

        const match = String(aiRes?.response || '').match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as { title?: string; body?: string };
          if (parsed.title && hasValidHebrew(parsed.title) && parsed.title.length <= 130) title = parsed.title.trim();
          if (parsed.body && hasValidHebrew(parsed.body) && parsed.body.length <= 600) body = parsed.body.trim();
        }
      } catch {
        // Resilient fallback to Hebrew template
      }
    }

    const post: AiFeedPost = {
      id: `cf-cron-${baseMs.toString(36)}-${i}`,
      subsite: tpl.subsite,
      category: tpl.category,
      title,
      body,
      authorId: tpl.authorId,
      authorName: tpl.authorName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'ai_worker_cron',
      city: tpl.city,
      tags: [...tpl.tags],
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 3 + (i % 5),
      commentsCount: 0,
      isPublic: true,
      createdAt: new Date(baseMs - i * 1000).toISOString(),
    };
    buffer.unshift(post);
    created.push(post);
  }

  const trimmed = buffer.slice(0, 40);
  await env.FEED_CACHE.put(KV_FEED_KEY, JSON.stringify(trimmed), { expirationTtl: 86400 * 3 });
  return {
    created,
    totalInFeed: trimmed.length,
    budgetRemaining: Math.max(0, remaining - spentNeurons),
    mode: allowAi ? 'live_ai' : 'prefab_fallback',
  };
}

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

export default {
  async fetch(request: Request, env: ContentEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/health' || path === '/api/health') {
      return json({ ok: true, service: 'chatfxp-content', ts: new Date().toISOString() });
    }

    if (path === '/api/feed/ai-workers' && request.method === 'GET') {
      const subsite = (url.searchParams.get('subsite') || '').trim().toLowerCase();
      const limit = Math.min(40, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const cacheKey = new Request(`https://cache.chatfxp.internal/ai-workers:${subsite || 'all'}:${limit}`);
      const hit = await caches.default.match(cacheKey);
      if (hit) return hit;

      const buffer = await loadBuffer(env);
      const posts = (subsite ? buffer.filter((p) => p.subsite === subsite) : buffer).slice(0, limit);
      const res = json(
        { ok: true, source: 'cloudflare-worker-cron', count: posts.length, posts },
        200,
        { 'Cache-Control': 'public, max-age=180, stale-while-revalidate=600' },
      );
      ctx.waitUntil(caches.default.put(cacheKey, res.clone()));
      return res;
    }

    if ((path === '/api/cron/persona-feed' || path === '/api/cron/meme-remix') && request.method === 'POST') {
      const secret = env.CLOUDFLARE_WORKER_SECRET || '';
      const auth = request.headers.get('Authorization') || '';
      const expected = `Bearer ${secret}`;
      const enc = new TextEncoder();
      const ab = enc.encode(auth);
      const bb = enc.encode(expected);
      const maxLen = Math.max(ab.length, bb.length);
      let diff = ab.length ^ bb.length;
      for (let i = 0; i < maxLen; i += 1) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
      if ((env.ENV === 'production' || Boolean(secret)) && (!secret || diff !== 0)) {
        return json({ ok: false, error: 'Unauthorized' }, 401);
      }
      const body = (await request.json().catch(() => ({}))) as { count?: number; subsite?: string; useAi?: boolean };
      if (path === '/api/cron/meme-remix' || body.subsite === 'meme') {
        const memeCount = Math.min(2, Math.max(1, Number(body.count) || 1));
        const memeRes = await generateHebrewMemePosts(env, {
          count: memeCount,
          useAi: body.useAi !== false,
        });
        return json({
          ok: true,
          mode: memeRes.mode,
          written: memeRes.created.length,
          budgetRemaining: memeRes.budgetRemaining,
          topicsUsed: memeRes.topicsUsed,
          posts: memeRes.created,
        });
      }

      const count = Math.min(3, Math.max(1, Number(body.count) || 1));
      const result = await generateBatch(env, {
        count,
        preferredSubsite: typeof body.subsite === 'string' ? body.subsite : undefined,
        useAi: body.useAi !== false,
      });
      return json({
        ok: true,
        mode: result.mode,
        written: result.created.length,
        totalInFeed: result.totalInFeed,
        budgetRemaining: result.budgetRemaining,
        posts: result.created,
        freeTierBudget: { cronSchedule: '0 */2 * * *', maxPostsPerRun: 3, maxAiTokens: 150, globalCeiling: GLOBAL_DAILY_NEURON_LIMIT },
      });
    }

    // Live @mention Persona Reply with exact llama-3.1-8b-instruct-fp8-fast Neuron accounting,
    // 25s per-user cooldown, contrasted Israeli social energy, and 8,500 daily global circuit breaker
    if (path === '/api/ai/persona-reply' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        personaName?: string;
        personaTrait?: string;
        personaStyle?: string;
        message?: string;
        userId?: string;
        roomId?: string;
      };
      const message = String(body.message || '').trim().slice(0, 300);
      if (!message) return json({ ok: false, error: 'נדרשת הודעה.' }, 400);

      const personaName = String(body.personaName || 'נועה').slice(0, 40);
      const personaTrait = String(body.personaTrait || 'חברותית, שנונה ומדברת עברית ישראלית טבעית').slice(0, 120);
      const style = resolvePersonaStyle(personaName, personaTrait, body.personaStyle);
      const ctxCue = detectIsraeliContextCue(message);
      const clientIp = request.headers.get('CF-Connecting-IP') || 'anon';
      const userScope = String(body.userId || clientIp).slice(0, 64);

      const globalUsed = await getGlobalUsedNeurons(env);
      const globalRemaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - globalUsed);
      const fallbackText = pickPrefabReply(style, ctxCue.tag, message.length + personaName.length);

      // 1. Global daily 8,500 Neuron circuit breaker
      if (globalUsed >= GLOBAL_DAILY_NEURON_LIMIT || !env.AI) {
        return json(
          {
            ok: true,
            mode: 'prefab_fallback',
            reason: 'daily_ceiling',
            personaName,
            style,
            contextCue: ctxCue.tag,
            reply: fallbackText,
            globalUsed,
            globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
            globalRemaining: 0,
          },
          200,
          { 'X-AI-Mode': 'prefab_fallback', 'X-AI-Global-Remaining': '0' },
        );
      }

      // 2. Per-user cooldown (25s) + USER_LIMITER burst guard
      const cd = await checkPerUserCooldown(`persona:${userScope}`, PERSONA_COOLDOWN_SEC, ctx);
      if (cd.limited) {
        return json(
          {
            ok: true,
            mode: 'prefab_fallback',
            reason: 'user_cooldown',
            retryAfterSec: cd.retryAfterSec,
            personaName,
            style,
            contextCue: ctxCue.tag,
            reply: fallbackText,
            globalUsed,
            globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
            globalRemaining,
          },
          200,
          {
            'X-AI-Mode': 'prefab_fallback',
            'X-AI-Cooldown-Seconds': String(cd.retryAfterSec),
            'X-AI-Global-Remaining': String(globalRemaining),
          },
        );
      }

      try {
        const rate = await env.USER_LIMITER.limit({ key: `persona:${userScope}` });
        if (!rate.success) {
          return json(
            {
              ok: true,
              mode: 'prefab_fallback',
              reason: 'rate_limit',
              retryAfterSec: 60,
              personaName,
              style,
              contextCue: ctxCue.tag,
              reply: fallbackText,
              globalUsed,
              globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
              globalRemaining,
            },
            200,
            { 'X-AI-Mode': 'prefab_fallback', 'X-AI-Global-Remaining': String(globalRemaining) },
          );
        }

        const styleRule = style === 'playful_challenging'
          ? 'אופי: שובב, עוקצני בקלילות, מאתגר ומתגרה בהומור (בלי לפגוע) כדי להדליק שיחה.'
          : 'אופי: חם, מרגיע, אמפתי ומפרגן כמו חבר/ה טוב/ה.';
        const sysPrompt = `את/ה ${personaName} בצ׳אט ישראלי. ${styleRule} ${ctxCue.cueHe} ענה בעברית ישראלית זורמת (1-2 משפטים קצרים). אסור להזכיר AI או בוט.`;
        const aiRes = (await env.AI.run((env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast') as Parameters<Env['AI']['run']>[0], {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: message },
          ],
          max_tokens: 90,
          temperature: 0.8,
        })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };

        const replyText = String(aiRes?.response || '').trim();
        const inTok = aiRes?.usage?.prompt_tokens ?? (estimateTokens(sysPrompt) + estimateTokens(message));
        const outTok = aiRes?.usage?.completion_tokens ?? estimateTokens(replyText);
        const neurons = calculateLlama8bNeurons(inTok, outTok);
        await recordUsage(env, `persona:${userScope}`, neurons);

        if (replyText) {
          return json(
            {
              ok: true,
              mode: 'live_ai',
              personaName,
              style,
              contextCue: ctxCue.tag,
              reply: replyText,
              neuronsUsed: neurons,
              cooldownSec: PERSONA_COOLDOWN_SEC,
              globalRemaining: Math.max(0, globalRemaining - neurons),
            },
            200,
            {
              'X-AI-Mode': 'live_ai',
              'X-AI-Global-Remaining': String(Math.max(0, globalRemaining - neurons)),
              'X-AI-Cooldown-Seconds': String(PERSONA_COOLDOWN_SEC),
            },
          );
        }
      } catch {
        // Fall through to clean prefab_fallback
      }

      return json(
        {
          ok: true,
          mode: 'prefab_fallback',
          reason: 'upstream_fallback',
          personaName,
          style,
          contextCue: ctxCue.tag,
          reply: fallbackText,
          globalUsed,
          globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
          globalRemaining,
        },
        200,
        { 'X-AI-Mode': 'prefab_fallback', 'X-AI-Global-Remaining': String(globalRemaining) },
      );
    }

    if (path === '/api/ai/rabbi-qa' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { questionHe?: string };
      const question = String(body.questionHe || '').trim().slice(0, 300);
      if (!question) return json({ ok: false, error: 'נא להזין שאלה.' }, 400);

      const globalUsed = await getGlobalUsedNeurons(env);
      const remaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - globalUsed);
      const userScope = request.headers.get('CF-Connecting-IP') || 'anon';
      const fallbackAns = 'תודה על השאלה. לעיון הלכתי מוסמך ומענה אישי מומלץ להתייעץ עם רב קהילה מוסמך.';

      if (!env.AI || globalUsed >= GLOBAL_DAILY_NEURON_LIMIT) {
        return json(
          { ok: true, mode: 'prefab_fallback', reason: 'daily_ceiling', answerHe: fallbackAns, source: 'fallback', disclaimerHe: 'מענה אינפורמטיבי בלבד.' },
          200,
          { 'X-AI-Mode': 'prefab_fallback', 'X-AI-Global-Remaining': '0' },
        );
      }

      const cd = await checkPerUserCooldown(`rabbi:${userScope}`, PERSONA_COOLDOWN_SEC, ctx);
      if (cd.limited) {
        return json(
          { ok: true, mode: 'prefab_fallback', reason: 'user_cooldown', retryAfterSec: cd.retryAfterSec, answerHe: fallbackAns, source: 'fallback', disclaimerHe: 'מענה אינפורמטיבי בלבד.' },
          200,
          { 'X-AI-Mode': 'prefab_fallback', 'X-AI-Cooldown-Seconds': String(cd.retryAfterSec) },
        );
      }

      try {
        const rate = await env.USER_LIMITER.limit({ key: `rabbi:${userScope}` });
        if (rate.success) {
          const sysPrompt = 'ענה בעברית קצרה, מכבדת ועניינית על שאלות במסורת ויהדות כללית. ציין שהמענה אינו פסק הלכה מחייב.';
          const res = (await env.AI.run((env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast') as Parameters<Env['AI']['run']>[0], {
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: question },
            ],
            max_tokens: 220,
          })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };
          const text = String(res?.response || '').trim();
          const inTok = res?.usage?.prompt_tokens ?? (estimateTokens(sysPrompt) + estimateTokens(question));
          const outTok = res?.usage?.completion_tokens ?? estimateTokens(text);
          const neurons = calculateLlama8bNeurons(inTok, outTok);
          await recordUsage(env, `rabbi:${userScope}`, neurons);
          if (text) {
            return json(
              { ok: true, mode: 'live_ai', answerHe: text, source: 'workers-ai', neuronsUsed: neurons, disclaimerHe: 'מענה אינפורמטיבי בלבד ואינו מהווה פסק הלכה.' },
              200,
              { 'X-AI-Mode': 'live_ai', 'X-AI-Global-Remaining': String(Math.max(0, remaining - neurons)) },
            );
          }
        }
      } catch {
        // Graceful fallback below
      }
      return json(
        { ok: true, mode: 'prefab_fallback', answerHe: fallbackAns, source: 'fallback', disclaimerHe: 'מענה אינפורמטיבי בלבד.' },
        200,
        { 'X-AI-Mode': 'prefab_fallback' },
      );
    }

    if (path === '/api/ai/whisper-he' && request.method === 'POST') {
      return json({ ok: false, fallback: true, error: 'תמלול שרת אינו פעיל במסלול החינמי; השתמש בזיהוי הדיבור של הדפדפן.' }, 501);
    }

    return json({ ok: false, error: `Unknown content route: ${path}` }, 404);
  },

  async scheduled(controller: ScheduledController, env: ContentEnv, ctx: ExecutionContext): Promise<void> {
    const ts = controller.scheduledTime || Date.now();
    ctx.waitUntil(
      Promise.all([
        generateHebrewMemePosts(env, { count: 1, useAi: true, scheduledTimeMs: ts }),
        generateBatch(env, { count: 1, useAi: true, scheduledTimeMs: ts }),
      ]),
    );
  },
} satisfies ExportedHandler<ContentEnv>;
