import { useEffect, useMemo, useState } from 'react';
import { auth } from '../firebase';
import {
  Check,
  Cloud,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  buildWranglerConfigJsonc,
  getEffectiveDomain,
  isValidDomainName,
  loadCustomDomainMap,
  ROOT_DOMAIN,
  saveCustomDomainMap,
  SUBSITE_DOMAINS,
} from '../config/domains';
import type { SubsiteId } from '../types/portal';

interface CloudflareDomainsStatus {
  ok: boolean;
  isCloudflareEdge: boolean;
  currentHost: string;
  matchedSubsite: string;
  rootDomain: string;
  edgeColo: string | null;
  edgeCountry: string | null;
}

export function CloudflareDomainsPanel({
  onDomainsChanged,
}: {
  onDomainsChanged?: (map: Partial<Record<SubsiteId, string>>) => void;
}) {
  const [customMap, setCustomMap] = useState<Partial<Record<SubsiteId, string>>>(loadCustomDomainMap);
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>(() => {
    const saved = loadCustomDomainMap();
    const init: Record<string, string> = {};
    for (const entry of SUBSITE_DOMAINS) {
      init[entry.subsite] = saved[entry.subsite] || entry.defaultDomain;
    }
    return init;
  });
  const [domainError, setDomainError] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const [edgeInfo, setEdgeInfo] = useState<CloudflareDomainsStatus | null>(null);
  const [cfStatus, setCfStatus] = useState<{
    connected: boolean;
    mode: string;
    model: string;
    gifProvider: string;
    workerHost: string | null;
    tokenVerified?: boolean;
    hasDirectRest?: boolean;
    hasWorkerSecret?: boolean;
    hasKlipy?: boolean;
  } | null>(null);
  const [cfTestLoading, setCfTestLoading] = useState(false);
  const [cfTestResult, setCfTestResult] = useState<{
    connected: boolean;
    provider: string;
    latencyMs: number;
    reply: string;
    cardUrl?: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'wrangler' | 'cmd' | 'dns' | null>(null);

  useEffect(() => {
    fetch('/api/cloudflare/domains')
      .then((res) => res.json())
      .then((data: CloudflareDomainsStatus) => setEdgeInfo(data))
      .catch(() => {});

    fetch('/api/cloudflare/status')
      .then((res) => res.json())
      .then((data) => setCfStatus(data))
      .catch(() => {});
  }, []);

  const generatedWranglerJsonc = useMemo(
    () => buildWranglerConfigJsonc(customMap),
    [customMap],
  );

  const dnsSummaryText = useMemo(() => {
    const lines = [
      `# Cloudflare DNS (Unified single-domain setup via wrangler.jsonc custom_domain: true)`,
      `${ROOT_DOMAIN}          -> Cloudflare Worker (chatfxp-portal)`,
      `www.${ROOT_DOMAIN}      -> Cloudflare Worker (chatfxp-portal)`,
      `# In-house paths on ${ROOT_DOMAIN} (${SUBSITE_DOMAINS.length} hubs):`,
    ];
    for (const entry of SUBSITE_DOMAINS) {
      const dom = getEffectiveDomain(entry.subsite, customMap);
      lines.push(`${dom.padEnd(28)} -> /${entry.subsite} (${entry.labelHe})`);
    }
    return lines.join('\n');
  }, [customMap]);

  const handleSaveDomains = () => {
    setDomainError('');
    const nextMap: Partial<Record<SubsiteId, string>> = {};
    for (const entry of SUBSITE_DOMAINS) {
      const raw = (draftInputs[entry.subsite] || '').trim().toLowerCase();
      if (!raw || raw === entry.defaultDomain) continue;
      if (!isValidDomainName(raw)) {
        setDomainError(`הדומיין "${raw}" עבור ${entry.labelHe} אינו תקין (דוגמה: ${entry.defaultDomain}).`);
        return;
      }
      nextMap[entry.subsite] = raw;
    }
    setCustomMap(nextMap);
    saveCustomDomainMap(nextMap);
    onDomainsChanged?.(nextMap);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2200);
  };

  const handleResetDefaults = () => {
    const defaults: Record<string, string> = {};
    for (const entry of SUBSITE_DOMAINS) defaults[entry.subsite] = entry.defaultDomain;
    setDraftInputs(defaults);
    setCustomMap({});
    saveCustomDomainMap({});
    onDomainsChanged?.({});
    setDomainError('');
  };

  const copyText = async (text: string, key: 'wrangler' | 'cmd' | 'dns') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
  };

  const handleTestCloudflare = async () => {
    setCfTestLoading(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      const [domRes, aiRes] = await Promise.all([
        fetch('/api/cloudflare/domains').then((r) => r.json()).catch(() => null),
        fetch('/api/cloudflare/ai', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
          },
          body: JSON.stringify({ mode: 'ping', prompt: `בדיקת חיבור Cloudflare לכל ${SUBSITE_DOMAINS.length} הדומיינים` }),
        }).then((r) => r.json()),
      ]);
      if (domRes && domRes.ok) setEdgeInfo(domRes as CloudflareDomainsStatus);
      const data = aiRes as {
        connected?: boolean;
        provider?: string;
        latencyMs?: number;
        reply?: string;
        gifCard?: { previewUrl?: string };
      };
      setCfTestResult({
        connected: Boolean(data.connected),
        provider: data.provider || 'self-wired-local',
        latencyMs: data.latencyMs || 0,
        reply: data.reply || 'מנוע מוכן',
        cardUrl: data.gifCard?.previewUrl,
      });
    } catch {
      setCfTestResult({
        connected: false,
        provider: 'error',
        latencyMs: 0,
        reply: 'לא ניתן היה להשלים בדיקה כרגע.',
      });
    } finally {
      setCfTestLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Status & Live Cloudflare Edge Check */}
      <div className="p-4 rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Cloud className="w-4 h-4 text-orange-500" />
              חיבור Cloudflare Workers · {SUBSITE_DOMAINS.length} מתחמים מאוחדים תחת chatfxp.com
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              כל {SUBSITE_DOMAINS.length} המתחמים פועלים כנתיבים פנימיים תחת <code className="font-mono" dir="ltr">chatfxp.com</code> ו-<code className="font-mono" dir="ltr">www.chatfxp.com</code> עם <code className="font-mono" dir="ltr">wrangler.jsonc</code> ו-SSL אוטומטי.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleTestCloudflare()}
            disabled={cfTestLoading}
            className="h-9 px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {cfTestLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            בדוק Cloudflare Edge
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">מצב רשת Cloudflare</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {edgeInfo?.isCloudflareEdge
                ? `מחובר ל-Cloudflare Edge (${edgeInfo.edgeColo || 'CF'})`
                : cfStatus?.connected
                  ? cfStatus.tokenVerified
                    ? 'Cloudflare API מאומת ומחובר חי'
                    : 'Cloudflare Workers AI מחובר חי'
                  : 'מוכן לפריסת Cloudflare (תצוגה מקדימה)'}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">דומיינים מוגדרים ב-wrangler.jsonc</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              chatfxp.com + www ({SUBSITE_DOMAINS.length} נתיבים פנימיים)
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[10px] text-slate-500">מודל Workers AI</div>
            <div className="font-mono text-[11px] text-slate-900 dark:text-slate-100 mt-0.5 truncate" dir="ltr">
              {cfStatus?.model || '@cf/meta/llama-3.1-8b-instruct'}
            </div>
          </div>
        </div>

        {cfTestResult && (
          <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {cfTestResult.connected ? 'Cloudflare Workers AI מחובר חי!' : 'פלאגין Cloudflare מוכן לפריסה'} ({cfTestResult.provider})
              </span>
              <span className="font-mono text-[11px] text-slate-500">{cfTestResult.latencyMs}ms</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{cfTestResult.reply}</p>
          </div>
        )}
      </div>

      {/* 14-Site Domain Mapping Editor */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              מפת הנתיבים — {SUBSITE_DOMAINS.length} מתחמים תחת chatfxp.com
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              ברירת המחדל היא נתיב פנימי נקי תחת <span className="font-mono" dir="ltr">chatfxp.com/&lt;hub&gt;</span> (אופציונלי: ניתן להזין דומיין עצמאי נפרד כגון <span className="font-mono" dir="ltr">shlish.co.il</span>).
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              ברירת מחדל
            </button>
            <button
              type="button"
              onClick={handleSaveDomains}
              className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              שמור מפת דומיינים
            </button>
          </div>
        </div>

        {domainError && (
          <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{domainError}</div>
        )}
        {savedBanner && (
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            מפת הדומיינים עודכנה וקובץ wrangler.jsonc למטה סונכרן אוטומטית!
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUBSITE_DOMAINS.map((entry) => {
            const currentVal = draftInputs[entry.subsite] ?? entry.defaultDomain;
            return (
              <div
                key={entry.subsite}
                className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800"
              >
                <div className="w-24 shrink-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {entry.labelHe}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400" dir="ltr">
                    /{entry.subsite}
                  </div>
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={currentVal}
                  onChange={(e) =>
                    setDraftInputs((prev) => ({ ...prev, [entry.subsite]: e.target.value }))
                  }
                  className="flex-1 min-w-0 h-8 px-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                {(currentVal.trim() === entry.defaultDomain || isValidDomainName(currentVal)) && (
                  <a
                    href={currentVal.trim() === entry.defaultDomain ? `/${entry.subsite}` : `https://${currentVal.trim()}`}
                    target={currentVal.trim() === entry.defaultDomain ? undefined : '_blank'}
                    rel={currentVal.trim() === entry.defaultDomain ? undefined : 'noopener noreferrer'}
                    title={`פתח https://${currentVal.trim()}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 1-Step Cloudflare Connect Command */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          איך מחברים לחשבון ה-Cloudflare שלך (בלי API Keys)
        </div>
        <ol className="list-decimal pr-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <li>
            ודא שהדומיין <code className="font-mono bg-slate-200/70 dark:bg-slate-800 px-1 rounded" dir="ltr">chatfxp.com</code> (וכל דומיין עצמאי שבחרת למעלה) משויך לחשבון ה-Cloudflare שלך.
          </li>
          <li>
            ב-<strong>Cloudflare Dashboard → Workers &amp; Pages → Create → Connect to Git</strong> חבר את הריפוזיטורי — Cloudflare יזהה אוטומטית את <code className="font-mono" dir="ltr">wrangler.jsonc</code> ויחבר את כל {SUBSITE_DOMAINS.length} הדומיינים עם SSL אוטומטי.
          </li>
          <li>
            או לפריסה מיידית מהטרמינל (עם OAuth ישיר בדפדפן, בלי מפתחות):
          </li>
        </ol>
        <div className="relative">
          <button
            type="button"
            onClick={() => void copyText('npx wrangler login && npm run deploy:cf', 'cmd')}
            className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium"
          >
            {copiedKey === 'cmd' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'cmd' ? 'הועתק' : 'העתק פקודה'}
          </button>
          <pre dir="ltr" className="p-3 rounded-lg bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto">
            npx wrangler login &amp;&amp; npm run deploy:cf
          </pre>
        </div>
      </div>

      {/* Generated wrangler.jsonc (consolidated chatfxp.com + www) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            wrangler.jsonc — דומיין מאוחד chatfxp.com + www (custom_domain: true)
          </span>
          <button
            type="button"
            onClick={() => void copyText(dnsSummaryText, 'dns')}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            {copiedKey === 'dns' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'dns' ? 'רשימת DNS הועתקה' : 'העתק טבלת DNS'}
          </button>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => void copyText(generatedWranglerJsonc, 'wrangler')}
            className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium"
          >
            {copiedKey === 'wrangler' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'wrangler' ? 'הועתק' : 'העתק wrangler.jsonc'}
          </button>
          <pre
            dir="ltr"
            className="p-3.5 pt-10 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed"
          >
            {generatedWranglerJsonc}
          </pre>
        </div>
      </div>
    </div>
  );
}
