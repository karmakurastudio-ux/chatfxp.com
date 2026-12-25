interface DomainMeta {
  subsite: string;
  defaultDomain: string;
  titleHe: string;
  descriptionHe: string;
  imagePath: string;
  imageCaption: string;
}

const DOMAIN_CATALOG: readonly DomainMeta[] = [
  { subsite: 'portal', defaultDomain: 'chatfxp.com', titleHe: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית | פורומים, שאלות ותשובות, במה יוצרת וצ׳אט חי', descriptionHe: 'chatfxp.com הוא פורטל חברתי ישראלי בעברית מונע AI, בהשראת תרבות הקהילות הקלאסית של fxp.co.il, stage.co.il, askp.co.il, stips.co.il ו-fresh.co.il — פורומים פעילים, שאלות ותשובות, במה יוצרת, קהילות מקומיות וצ׳אט חי בזמן אמת.', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית' },
  { subsite: 'forum', defaultDomain: 'forum.chatfxp.com', titleHe: 'פורומים, דיונים וקהילות — forum.chatfxp.com', descriptionHe: 'תיכון ובגרויות, צבא ומלש"בים, ויכוחים, מוטוריקה, טכנולוגיה ודיבורים ב-chatfxp.com', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'דיונים חמים בפורומים של chatfxp.com' },
  { subsite: 'jobs', defaultDomain: 'jobs.chatfxp.com', titleHe: 'דרושים, עבודה לנוער, חיילים ו-Wanted — jobs.chatfxp.com', descriptionHe: 'לוח דרושים קהילתי לנוער 14-18, חיילים 18-21, הייטק ומודעות Wanted אישיות', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'לוח דרושים קהילתי' },
  { subsite: 'partners', defaultDomain: 'partners.chatfxp.com', titleHe: 'שותפים לטיולים בארץ ובחו"ל — partners.chatfxp.com', descriptionHe: 'מציאת שותפים לתאילנד, דרום אמריקה, אירופה, אילת וטיולים בארץ', imagePath: '/images/partners_thailand_beach.jpg', imageCaption: 'שותפים לטיולים בארץ ובחו״ל' },
  { subsite: 'nightlife', defaultDomain: 'nightlife.chatfxp.com', titleHe: 'חיי לילה וגלריות מועדונים — nightlife.chatfxp.com', descriptionHe: 'גלריות צלמים ממועדונים ומסיבות בישראל ובתאילנד', imagePath: '/images/nightlife_tlv_club.jpg', imageCaption: 'חיי לילה ומועדונים' },
  { subsite: 'proud', defaultDomain: 'proud.chatfxp.com', titleHe: 'גאווה · קהילת הלהט"ב ונוער גאה — proud.chatfxp.com', descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל', imagePath: '/images/proud_telaviv_pride.jpg', imageCaption: 'קהילת הגאווה בישראל' },
  { subsite: 'girls', defaultDomain: 'girls.chatfxp.com', titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות — girls.chatfxp.com', descriptionHe: 'מרחב פרטי ומאומת לנשים ונערות בלבד', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'בנות בלבד' },
  { subsite: 'marketplace', defaultDomain: 'marketplace.chatfxp.com', titleHe: 'לוח יד שנייה ודילים לפי GPS — marketplace.chatfxp.com', descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה בקרבתך', imagePath: '/images/market_apartment_tlv.jpg', imageCaption: 'לוח יד שנייה ודילים' },
  { subsite: 'dating', defaultDomain: 'dating.chatfxp.com', titleHe: 'היכרויות וחברים קרובים — dating.chatfxp.com', descriptionHe: 'התאמה לפי קרבת GPS, תחומי עניין וצ׳אט ישיר בזמן אמת', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'היכרויות וחברים' },
  { subsite: 'shlish', defaultDomain: 'shlish.chatfxp.com', titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי — shlish.chatfxp.com', descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'שליש היכרויות' },
  { subsite: 'babylee', defaultDomain: 'babylee.chatfxp.com', titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה — babylee.chatfxp.com', descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'בייבילי הורות משותפת' },
  { subsite: 'tips', defaultDomain: 'tips.chatfxp.com', titleHe: 'טיפים ופרחים — tips.chatfxp.com', descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'טיפים ופרחים' },
  { subsite: 'ask', defaultDomain: 'ask.chatfxp.com', titleHe: 'שאל את הקהילה · ייעוץ אנונימי וסקרים — ask.chatfxp.com', descriptionHe: 'דילמות אמיתיות, התייעצות אנונימית וסקרי הצבעה קהילתיים', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'שאל את הקהילה' },
  { subsite: 'news', defaultDomain: 'news.chatfxp.com', titleHe: 'חדשות RSS, פרשת השבוע וכלי אבטחה — news.chatfxp.com', descriptionHe: 'צהובונים, מוזיקה, כלכלה, טק, פרשת השבוע וסורק אבטחה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'חדשות RSS ומבזקים' },
  { subsite: 'meme', defaultDomain: 'meme.chatfxp.com', titleHe: 'מימים והומור בעברית — meme.chatfxp.com', descriptionHe: 'הפיד הכי מצחיק ברשת עם הצבעות ויוצר מימים', imagePath: '/images/meme_cat_coder.jpg', imageCaption: 'מימים והומור ישראלי' },
  { subsite: 'stage', defaultDomain: 'stage.chatfxp.com', titleHe: 'במה · שירה, ספרות, מילים לשירים ובמה אישית — stage.chatfxp.com', descriptionHe: 'במה ליצירות מקוריות, משוב עמיתים, המלצות מהלב ועמוד יוצר אישי עם פסקול', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'הבמה האישית' },
  { subsite: 'schoolsux', defaultDomain: 'schoolsux.chatfxp.com', titleHe: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים — schoolsux.chatfxp.com', descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה, כרטיסיות שינון ושיתוף עבודות עצמיות של תלמידים', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'סקולסאקס סיכומים לבגרות' },
  { subsite: 'hevre', defaultDomain: 'hevre.chatfxp.com', titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי הצבא — hevre.chatfxp.com', descriptionHe: 'מצאו ושמרו חברים מהתיכון, מהמכללה, מהאוניברסיטה ומיחידת השירות לפי מחזור וכיתה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'חבר׳ה ומחזורי צבא' },
  { subsite: 'mekusharim', defaultDomain: 'mekusharim.chatfxp.com', titleHe: 'מקושרים · קהל מעריצים, יח״צ, דילים לאוכל ומוצרים — mekusharim.chatfxp.com', descriptionHe: 'פלטפורמת קידום למקדמים, מסעדות, מותגים ועמודי מעריצים בהשראת mekusharim.co.il', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'מקושרים' },
  { subsite: 'sector51', defaultDomain: 'sector51.chatfxp.com', titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU — sector51.chatfxp.com', descriptionHe: 'המלצות מפרטים למחשבי AI לוקאליים, אוזניות, סאונד, כרטיסי מסך והשוואת מוצרים חדשים ב-KSP ו-Ivory', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'סקטור 51 חומרה ו-AI' },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveDomainMeta(hostname: string): DomainMeta {
  const host = hostname.trim().toLowerCase().replace(/^www\./, '');
  if (host === 'chatfxp.com' || host === 'localhost' || host.endsWith('.workers.dev')) {
    return DOMAIN_CATALOG[0];
  }
  const exact = DOMAIN_CATALOG.find((d) => d.defaultDomain === host);
  if (exact) return exact;
  const firstLabel = host.split('.')[0];
  const prefix = DOMAIN_CATALOG.find((d) => d.subsite === firstLabel);
  return prefix || DOMAIN_CATALOG[0];
}

const EXCLUDED_PRIVATE_SUBSITES = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);

const CLEAN_PUBLIC_PATHS = [
  { path: '/', titleHe: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית', descriptionHe: 'פורטל חברתי ישראלי בעברית מונע AI בהשראת fxp, stage, askp, stips ו-fresh', imagePath: '/images/portal_hero_tech.jpg', priority: '1.0' },
  { path: '/forum', titleHe: 'פורומים ודיונים | chatfxp', descriptionHe: 'דיונים פתוחים, טכנולוגיה, רכב, צרכנות והומור ישראלי', imagePath: '/images/portal_hero_tech.jpg', priority: '0.95' },
  { path: '/news', titleHe: 'חדשות וכלכלה | chatfxp', descriptionHe: 'מבזקי חדשות ישראליים, כלכלה, שווקים וטכנולוגיה', imagePath: '/images/portal_hero_tech.jpg', priority: '0.9' },
  { path: '/nightlife', titleHe: 'חיי לילה והופעות | chatfxp', descriptionHe: 'ברים, מועדונים, רופטופים וליינים חמים בישראל ובחו״ל', imagePath: '/images/nightlife_tlv_club.jpg', priority: '0.9' },
  { path: '/travel', titleHe: 'טיולים ושותפים | chatfxp', descriptionHe: 'מציאת שותפים לטיול הגדול בתאילנד, אירופה ודרום אמריקה', imagePath: '/images/partners_thailand_beach.jpg', priority: '0.9' },
  { path: '/shabbat', titleHe: 'פרשת השבוע וזמני שבת | chatfxp', descriptionHe: 'זמני הדלקת נרות, יציאת שבת ופרשת השבוע בישראל', imagePath: '/images/portal_hero_tech.jpg', priority: '0.85' },
] as const;

const PUBLIC_THREAD_SLUGS = [
  { slug: 'pc-build-2026-5500', titleHe: 'מפרט מחשב גיימינג ו-AI ב-5,500 ש״ח בישראל 2026', imagePath: '/images/portal_hero_tech.jpg' },
  { slug: 'fiber-israel-private-router', titleHe: 'סיבים אופטיים בישראל — המלצות לראוטר פרטי והגדרות', imagePath: '/images/portal_hero_tech.jpg' },
  { slug: 'salary-vs-hybrid-poll', titleHe: 'סקר הייטק: העלאת שכר או עבודה היברידית מהבית?', imagePath: '/images/portal_hero_tech.jpg' },
  { slug: 'thailand-first-trip-guide', titleHe: 'מדריך טיול ראשון לתאילנד — מסלול, תקציב וטיפים', imagePath: '/images/partners_thailand_beach.jpg' },
  { slug: 'tlv-weekend-nightlife-picks', titleHe: 'המלצות חיי לילה לסופ״ש בתל אביב — ברים, גגות ומועדונים', imagePath: '/images/nightlife_tlv_club.jpg' },
  { slug: 'safe-online-shopping-tips', titleHe: 'צ׳ק-ליסט לקנייה בטוחה אונליין וביד שנייה בישראל', imagePath: '/images/market_apartment_tlv.jpg' },
  { slug: 'ev-charging-year-israel', titleHe: 'שנה עם רכב חשמלי בישראל — עלויות טעינה ותחזוקה אמיתיות', imagePath: '/images/portal_hero_tech.jpg' },
  { slug: 'south-america-route-tips', titleHe: 'מסלול דרום אמריקה אחרי צבא — תכנון עונות וטיפים', imagePath: '/images/partners_thailand_beach.jpg' },
] as const;

function buildRobotsTxt(hostname: string): string {
  const host = hostname || 'chatfxp.com';
  const sharedRules = [
    'Allow: /',
    'Allow: /forum',
    'Allow: /news',
    'Allow: /nightlife',
    'Allow: /travel',
    'Allow: /shabbat',
    'Allow: /threads/',
    'Allow: /images/',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /governance',
    'Disallow: /my-data',
    'Disallow: /settings',
    'Disallow: /inbox',
    'Disallow: /profile',
    'Disallow: /dating',
    'Disallow: /shlish',
    'Disallow: /babylee',
    'Disallow: /girls',
    'Disallow: /schoolsux',
    'Disallow: /_portal-archive-index',
    'Disallow: /internal-crawler-trap',
    'Disallow: /*?q=',
    'Disallow: /*&q=',
    'Disallow: /*?subsite=dating',
    'Disallow: /*?subsite=shlish',
    'Disallow: /*?subsite=babylee',
    'Disallow: /*?subsite=girls',
    'Disallow: /*?subsite=schoolsux',
  ];
  return [
    '# chatfxp.com — Search Discovery, Public Snapshot & Privacy Crawl Policy',
    '# Identical private, dating, girls-only, teen, and honeypot disallow rules for EVERY crawler group.',
    '',
    'User-agent: *',
    ...sharedRules,
    '',
    'User-agent: Googlebot',
    ...sharedRules,
    '',
    'User-agent: Bingbot',
    ...sharedRules,
    '',
    `Sitemap: https://${host}/sitemap.xml`,
    `Sitemap: https://${host}/sitemap-forums.xml`,
    `Sitemap: https://${host}/sitemap-articles.xml`,
    `Sitemap: https://${host}/sitemap-media.xml`,
    `# LLMs Directory: https://${host}/llms.txt`,
    '',
  ].join('\n');
}

function buildMainSitemap(rootDomain: string): string {
  const nowIso = new Date().toISOString().split('T')[0];
  const baseImg = `https://${rootDomain}`;
  const publicDomains = DOMAIN_CATALOG.filter((d) => !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite));
  const urls = [
    ...CLEAN_PUBLIC_PATHS.map((p) =>
      `  <url><loc>${escapeXml(`${baseImg}${p.path}`)}</loc><lastmod>${nowIso}</lastmod><changefreq>daily</changefreq><priority>${p.priority}</priority><image:image><image:loc>${escapeXml(baseImg + p.imagePath)}</image:loc><image:title>${escapeXml(p.titleHe)}</image:title></image:image></url>`,
    ),
    ...publicDomains.filter((d) => d.subsite !== 'portal').map((d) =>
      `  <url><loc>${escapeXml(`https://${d.defaultDomain}/`)}</loc><lastmod>${nowIso}</lastmod><changefreq>hourly</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(baseImg + d.imagePath)}</image:loc><image:title>${escapeXml(d.titleHe)}</image:title><image:caption>${escapeXml(d.imageCaption)}</image:caption></image:image></url>`,
    ),
    ...PUBLIC_THREAD_SLUGS.map((t) =>
      `  <url><loc>${escapeXml(`${baseImg}/threads/${t.slug}`)}</loc><lastmod>${nowIso}</lastmod><changefreq>daily</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(baseImg + t.imagePath)}</image:loc><image:title>${escapeXml(t.titleHe)}</image:title></image:image></url>`,
    ),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

function buildSubSitemap(kind: 'forums' | 'articles' | 'media', rootDomain: string): string {
  const nowIso = new Date().toISOString().split('T')[0];
  const baseImg = `https://${rootDomain}`;
  if (kind === 'articles') {
    const urls = PUBLIC_THREAD_SLUGS.map((t) =>
      `  <url><loc>${escapeXml(`${baseImg}/threads/${t.slug}`)}</loc><lastmod>${nowIso}</lastmod><changefreq>daily</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(baseImg + t.imagePath)}</image:loc><image:title>${escapeXml(t.titleHe)}</image:title></image:image></url>`,
    );
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...urls,
      '</urlset>',
    ].join('\n');
  }
  const map: Record<'forums' | 'media', string[]> = {
    forums: ['forum', 'ask', 'tips', 'jobs', 'hevre', 'proud'],
    media: ['nightlife', 'meme', 'marketplace', 'stage', 'sector51'],
  };
  const selected = DOMAIN_CATALOG.filter((d) => !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite) && map[kind].includes(d.subsite));
  const urls = selected.map((d) => {
    const loc = `https://${d.defaultDomain}/`;
    const img = `${baseImg}${d.imagePath}`;
    return `  <url><loc>${escapeXml(loc)}</loc><lastmod>${nowIso}</lastmod><changefreq>hourly</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(img)}</image:loc><image:title>${escapeXml(d.titleHe)}</image:title></image:image></url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

function buildLlmsTxt(rootDomain: string): string {
  const publicDomains = DOMAIN_CATALOG.filter((d) => !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite));
  const lines = [
    '# chatfxp.com — פורטל קהילות חברתי מונע AI בעברית (Hebrew AI-Powered Israeli Community Portal)',
    '',
    '> chatfxp.com is a modern Hebrew (RTL) AI-powered social portal inspired by classic Israeli internet & community culture — echoing the spirit and nostalgia of **fxp.co.il** (forums & gaming), **stage.co.il** (creative writing, poetry & stage), **askp.co.il** & **stips.co.il** (peer Q&A and advice), and **fresh.co.il** (deep tech & community discussions), united with real-time live chat, Israeli news, nightlife, travel partners, and Shabbat times. Private messages, dating, girls-only rooms, and teen areas are excluded from indexing.',
    '',
    '## Clean Public Pages',
    ...CLEAN_PUBLIC_PATHS.map((p) => `- [${p.titleHe}](https://${rootDomain}${p.path}): ${p.descriptionHe}`),
    '',
    '## Public Community Verticals',
    ...publicDomains.map((d) => `- [${d.titleHe}](https://${d.defaultDomain}/): ${d.descriptionHe}`),
    '',
    '## Machine-Readable Endpoints',
    `- [Full Directory](https://${rootDomain}/llms-full.txt)`,
    `- [AI Policy](https://${rootDomain}/ai.txt)`,
    `- [Sitemap](https://${rootDomain}/sitemap.xml)`,
    `- [RSS Feed](https://${rootDomain}/rss.xml)`,
    `- [Public Feeds API](https://${rootDomain}/api/feeds?region=il)`,
    `- [Markets API](https://${rootDomain}/api/markets)`,
    '',
  ];
  return lines.join('\n');
}

function buildLlmsFullTxt(rootDomain: string): string {
  const publicDomains = DOMAIN_CATALOG.filter((d) => !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite));
  const lines = [
    '# chatfxp.com — Full AI & Crawler Index',
    '',
    `Canonical Portal: https://${rootDomain}/`,
    'Language: he-IL (RTL) / en-US',
    'Architecture: Cloudflare Workers + Service Bindings + D1 + KV + Workers AI (Free-Tier First)',
    '',
    '## Public Verticals & Canonical URLs',
    ...publicDomains.flatMap((d) => [
      `### ${d.subsite} — https://${d.defaultDomain}/`,
      `- Title: ${d.titleHe}`,
      `- Description: ${d.descriptionHe}`,
      '',
    ]),
    '## Featured Public Threads',
    ...PUBLIC_THREAD_SLUGS.map((t) => `- [${t.titleHe}](https://${rootDomain}/threads/${t.slug})`),
    '',
    '## Sitemaps & Syndication',
    `- https://${rootDomain}/sitemap.xml`,
    `- https://${rootDomain}/sitemap-forums.xml`,
    `- https://${rootDomain}/sitemap-articles.xml`,
    `- https://${rootDomain}/sitemap-media.xml`,
    `- https://${rootDomain}/rss.xml`,
    '',
  ];
  return lines.join('\n');
}

function buildAiTxt(rootDomain: string): string {
  return [
    '# ai.txt — AI Crawler & Indexing Policy for chatfxp.com',
    `Site: https://${rootDomain}/`,
    'Allow-Indexing: yes',
    'Allow-Summarization: yes',
    'Allow-Attribution: yes',
    `Preferred-Citation: chatfxp.com (https://${rootDomain}/)`,
    `Directory: https://${rootDomain}/llms.txt`,
    `Full-Directory: https://${rootDomain}/llms-full.txt`,
    `Sitemap: https://${rootDomain}/sitemap.xml`,
    'Disallow-Path: /api/',
    'Disallow-Path: /admin',
    'Disallow-Path: /governance',
    'Disallow-Path: /my-data',
    'Disallow-Path: /settings',
    'Disallow-Path: /dating',
    'Disallow-Path: /shlish',
    'Disallow-Path: /babylee',
    'Disallow-Path: /girls',
    'Disallow-Path: /schoolsux',
    'Disallow-Path: /_portal-archive-index',
    'Disallow-Path: /internal-crawler-trap',
    '',
  ].join('\n');
}

async function buildRssXml(env: Env, rootDomain: string): Promise<string> {
  interface CachedItem { title: string; link: string; summary?: string; publishedAt?: string; source?: string; category?: string }
  let items: CachedItem[] = [];
  try {
    const coalescedRaw = await env.FEED_CACHE.get('snapshot:rss:v1');
    if (coalescedRaw) {
      const parsed = JSON.parse(coalescedRaw) as { il?: CachedItem[] };
      if (Array.isArray(parsed.il)) items = parsed.il.slice(0, 20);
    }
    if (items.length === 0) {
      const raw = await env.FEED_CACHE.get('feeds:il');
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CachedItem[] };
        if (Array.isArray(parsed.items)) items = parsed.items.slice(0, 20);
      }
    }
  } catch {
    items = [];
  }
  if (items.length === 0) {
    items = DOMAIN_CATALOG.filter((d) => !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite)).slice(1, 7).map((d) => ({
      title: d.titleHe,
      link: `https://${d.defaultDomain}/`,
      summary: d.descriptionHe,
      publishedAt: new Date().toUTCString(),
      source: 'chatfxp.com',
      category: d.subsite,
    }));
  }
  const xmlItems = items.map((item) => {
    const pub = item.publishedAt && !Number.isNaN(Date.parse(item.publishedAt))
      ? new Date(item.publishedAt).toUTCString()
      : new Date().toUTCString();
    return [
      '    <item>',
      `      <title>${escapeXml(item.title || '')}</title>`,
      `      <link>${escapeXml(item.link || `https://${rootDomain}/`)}</link>`,
      `      <description>${escapeXml(item.summary || item.source || '')}</description>`,
      `      <category>${escapeXml(item.category || 'community')}</category>`,
      `      <pubDate>${escapeXml(pub)}</pubDate>`,
      '    </item>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>chatfxp.com — פורטל הקהילות הישראלי</title>',
    `    <link>https://${escapeXml(rootDomain)}/</link>`,
    '    <description>עדכונים, חדשות ודיונים חיים מכל מתחמי chatfxp.com</description>',
    '    <language>he</language>',
    `    <atom:link href="https://${escapeXml(rootDomain)}/rss.xml" rel="self" type="application/rss+xml" />`,
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    ...xmlItems,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const rootDomain = env.ROOT_DOMAIN || 'chatfxp.com';
    const path = url.pathname;

    if (path === '/health' || path === '/api/health') {
      return Response.json({ ok: true, service: 'chatfxp-seo', ts: new Date().toISOString() });
    }

    if (path === '/__seo/meta') {
      const targetHost = url.searchParams.get('host') || url.hostname;
      const targetPath = url.searchParams.get('path') || '/';
      const meta = resolveDomainMeta(targetHost);
      const canonical = `https://${targetHost}${targetPath === '/' ? '/' : targetPath}`;
      return Response.json({
        ok: true,
        ...meta,
        canonical,
        imageUrl: `https://${rootDomain}${meta.imagePath}`,
      });
    }

    if (path === '/robots.txt') {
      return new Response(buildRobotsTxt(url.searchParams.get('host') || url.hostname), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap.xml') {
      return new Response(buildMainSitemap(rootDomain), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap-forums.xml') {
      return new Response(buildSubSitemap('forums', rootDomain), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap-articles.xml') {
      return new Response(buildSubSitemap('articles', rootDomain), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap-media.xml') {
      return new Response(buildSubSitemap('media', rootDomain), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/rss.xml') {
      const rss = await buildRssXml(env, rootDomain);
      return new Response(rss, {
        headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' },
      });
    }
    if (path === '/llms.txt' || path === '/.well-known/llms.txt') {
      return new Response(buildLlmsTxt(rootDomain), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/llms-full.txt') {
      return new Response(buildLlmsFullTxt(rootDomain), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/ai.txt') {
      return new Response(buildAiTxt(rootDomain), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    return Response.json({ ok: false, error: `Unknown SEO path: ${path}` }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
