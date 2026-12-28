import type { SubsiteId } from '../types/portal';

export interface SubsiteDomainEntry {
  subsite: SubsiteId;
  defaultDomain: string;
  labelHe: string;
  titleHe: string;
  descriptionHe: string;
}

export const ROOT_DOMAIN = 'chatfxp.com';

export const SUBSITE_DOMAINS: readonly SubsiteDomainEntry[] = [
  {
    subsite: 'forum',
    defaultDomain: 'chatfxp.com/forum',
    labelHe: 'פורומים',
    titleHe: 'פורומים, דיונים וקהילות — chatfxp.com',
    descriptionHe: 'תיכון ובגרויות, צבא ומלש"בים, ויכוחים, מוטוריקה, טכנולוגיה ודיבורים',
  },
  {
    subsite: 'jobs',
    defaultDomain: 'chatfxp.com/jobs',
    labelHe: 'עבודה ודרושים',
    titleHe: 'דרושים, עבודה לנוער, חיילים ו-Wanted — chatfxp.com',
    descriptionHe: 'מגייסים מפרסמים משרות ומחפשי עבודה מפרסמים מודעות Wanted אישיות',
  },
  {
    subsite: 'partners',
    defaultDomain: 'chatfxp.com/partners',
    labelHe: 'שותפים לטיול',
    titleHe: 'שותפים לטיולים בארץ ובחו"ל — chatfxp.com',
    descriptionHe: 'מציאת שותפים לתאילנד, דרום אמריקה, אירופה, אילת וטיולים בארץ',
  },
  {
    subsite: 'nightlife',
    defaultDomain: 'chatfxp.com/nightlife',
    labelHe: 'חיי לילה',
    titleHe: 'חיי לילה · גלריות מועדונים בישראל ותאילנד — chatfxp.com',
    descriptionHe: 'צלמי מועדונים מעלים גלריות מהמסיבות הכי חמות בישראל ובתאילנד',
  },
  {
    subsite: 'proud',
    defaultDomain: 'chatfxp.com/proud',
    labelHe: 'גאווה',
    titleHe: 'גאווה · קהילת הלהט"ב ונוער גאה — chatfxp.com',
    descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל',
  },
  {
    subsite: 'girls',
    defaultDomain: 'chatfxp.com/girls',
    labelHe: 'בנות בלבד',
    titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות — chatfxp.com',
    descriptionHe: 'מרחב פרטי ומאומת לנשים ונערות בלבד',
  },
  {
    subsite: 'marketplace',
    defaultDomain: 'chatfxp.com/marketplace',
    labelHe: 'מרקטפלייס',
    titleHe: 'לוח יד שנייה ודילים לפי GPS — chatfxp.com',
    descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה בקרבתך',
  },
  {
    subsite: 'dating',
    defaultDomain: 'chatfxp.com/dating',
    labelHe: 'היכרויות',
    titleHe: 'היכרויות וחברים קרובים — chatfxp.com',
    descriptionHe: 'התאמה לפי קרבת GPS, תחומי עניין וצ׳אט ישיר בזמן אמת',
  },
  {
    subsite: 'shlish',
    defaultDomain: 'chatfxp.com/shlish',
    labelHe: 'שליש דתיים',
    titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי — chatfxp.com',
    descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי',
  },
  {
    subsite: 'babylee',
    defaultDomain: 'chatfxp.com/babylee',
    labelHe: 'בייבילי הורות',
    titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה — chatfxp.com',
    descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל',
  },
  {
    subsite: 'tips',
    defaultDomain: 'chatfxp.com/tips',
    labelHe: 'טיפים ופרחים',
    titleHe: 'טיפים ופרחים · שאלות ותשובות קהילתיות — chatfxp.com',
    descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה',
  },
  {
    subsite: 'ask',
    defaultDomain: 'chatfxp.com/ask',
    labelHe: 'ייעוץ וסקרים',
    titleHe: 'שאל את הקהילה · דילמות אנונימיות וסקרים — chatfxp.com',
    descriptionHe: 'התייעצות אנונימית וסקרי הצבעה קהילתיים',
  },
  {
    subsite: 'news',
    defaultDomain: 'chatfxp.com/news',
    labelHe: 'חדשות ומדורים',
    titleHe: 'חדשות RSS, פרשת השבוע וכלי אבטחה — chatfxp.com',
    descriptionHe: 'צהובונים, מוזיקה, כלכלה, טק, פרשת השבוע וסורק אבטחה',
  },
  {
    subsite: 'meme',
    defaultDomain: 'chatfxp.com/meme',
    labelHe: 'מימים',
    titleHe: 'מימים והומור בעברית — chatfxp.com',
    descriptionHe: 'הפיד הכי מצחיק ברשת עם הצבעות ויוצר מימים',
  },
  {
    subsite: 'stage',
    defaultDomain: 'chatfxp.com/stage',
    labelHe: 'במה ויצירה',
    titleHe: 'במה · ספרות, שירה, סיפורים, שירים וספרים מקוריים — chatfxp.com',
    descriptionHe: 'במה אישית ליצירה מהלב: שירה, נובלות, מילים לשירים, פרקי ספרים, משוב עמיתים והמלצות',
  },
  {
    subsite: 'schoolsux',
    defaultDomain: 'chatfxp.com/schoolsux',
    labelHe: 'סיכומים לבגרות',
    titleHe: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים — chatfxp.com',
    descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה (Book Reports), כרטיסיות שינון ועבודות תלמידים',
  },
  {
    subsite: 'hevre',
    defaultDomain: 'chatfxp.com/hevre',
    labelHe: 'חבר׳ה · תיכון ואונ׳',
    titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי גיוס — chatfxp.com',
    descriptionHe: 'שמרו חברים מהתיכון, מהאוניברסיטה ומהיחידה, הצטרפו למחזור שלכם וגלו איפה כולם היום',
  },
  {
    subsite: 'mekusharim',
    defaultDomain: 'chatfxp.com/mekusharim',
    labelHe: 'מקושרים · דילים ומעריצים',
    titleHe: 'מקושרים · קידום דילים, אוכל, מוצרים וקהל מעריצים — chatfxp.com',
    descriptionHe: 'זירת קידום למקדמים, עסקים, מסעדות ויוצרים: פרסום דילים, קופונים ובניית קהל מעריצים',
  },
  {
    subsite: 'sector51',
    defaultDomain: 'chatfxp.com/sector51',
    labelHe: 'סקטור 51 · חומרה ו-AI',
    titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק GPU — chatfxp.com',
    descriptionHe: 'מפרטים מומלצים למחשב AI לוקאלי, אוזניות, סאונד ומעקב שוק מחירי כרטיסי מסך עם KSP ו-Ivory',
  },
];

const CUSTOM_DOMAINS_STORAGE_KEY = 'chatfxp-cloudflare-custom-domains-v1';

export function isValidDomainName(raw: string): boolean {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 253) return false;
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(cleaned);
}

export function loadCustomDomainMap(): Partial<Record<SubsiteId, string>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_DOMAINS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Record<SubsiteId, string>> = {};
    for (const entry of SUBSITE_DOMAINS) {
      const val = parsed[entry.subsite];
      if (typeof val === 'string' && isValidDomainName(val)) {
        out[entry.subsite] = val.trim().toLowerCase();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveCustomDomainMap(map: Partial<Record<SubsiteId, string>>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_DOMAINS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

export function getEffectiveDomain(
  subsite: SubsiteId,
  customMap?: Partial<Record<SubsiteId, string>>,
): string {
  const override = customMap?.[subsite];
  if (override && isValidDomainName(override)) return override.trim().toLowerCase();
  const entry = SUBSITE_DOMAINS.find((d) => d.subsite === subsite);
  return entry ? entry.defaultDomain : `${ROOT_DOMAIN}/${subsite}`;
}

export function resolveSubsiteFromHostname(
  hostname: string,
  customMap?: Partial<Record<SubsiteId, string>>,
): SubsiteId | null {
  const host = hostname.trim().toLowerCase().replace(/^www\./, '');
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;

  // 1. Check custom standalone domain overrides first
  if (customMap) {
    for (const [subId, domain] of Object.entries(customMap)) {
      if (domain && domain.toLowerCase().replace(/^www\./, '') === host) {
        return subId as SubsiteId;
      }
    }
  }

  // 2. Root domain chatfxp.com -> forum
  if (host === ROOT_DOMAIN) return 'forum';

  // 3. Legacy prefix fallback (e.g. hevre.chatfxp.com during transition)
  const firstLabel = host.split('.')[0];
  const prefixMatch = SUBSITE_DOMAINS.find((d) => d.subsite === firstLabel);
  return prefixMatch ? prefixMatch.subsite : null;
}

export function buildWranglerConfigJsonc(
  customMap?: Partial<Record<SubsiteId, string>>,
): string {
  const seenDomains = new Set<string>();
  const routes: Array<{ pattern: string; custom_domain: true }> = [];

  const addDomain = (domain: string) => {
    const clean = domain.trim().toLowerCase();
    if (!clean || seenDomains.has(clean) || !isValidDomainName(clean)) return;
    seenDomains.add(clean);
    routes.push({ pattern: clean, custom_domain: true });
  };

  // Consolidated single-domain portal: apex + www only
  addDomain(ROOT_DOMAIN);
  addDomain(`www.${ROOT_DOMAIN}`);

  // Optional standalone non-chatfxp custom domain overrides only
  const customVars: Record<string, string> = {};
  if (customMap) {
    for (const entry of SUBSITE_DOMAINS) {
      const override = customMap[entry.subsite];
      if (override && isValidDomainName(override) && !override.endsWith(`.${ROOT_DOMAIN}`)) {
        addDomain(override);
        customVars[override] = entry.subsite;
      }
    }
  }

  const config: Record<string, unknown> = {
    $schema: './node_modules/wrangler/config-schema.json',
    name: 'chatfxp-portal',
    main: './worker/index.ts',
    compatibility_date: '2026-12-24',
    workers_dev: true,
    routes,
    assets: {
      directory: './dist',
      binding: 'ASSETS',
      not_found_handling: 'single-page-application',
      run_worker_first: ['/api/*', '/go/*', '/sitemap.xml', '/robots.txt', '/.well-known/security.txt', '/rss.xml', '/'],
    },
    ai: {
      binding: 'AI',
    },
    vars: {
      AI_MODEL: '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
      ROOT_DOMAIN,
      ...(Object.keys(customVars).length > 0
        ? { CUSTOM_DOMAINS_JSON: JSON.stringify(customVars) }
        : {}),
    },
  };

  return JSON.stringify(config, null, 2);
}
