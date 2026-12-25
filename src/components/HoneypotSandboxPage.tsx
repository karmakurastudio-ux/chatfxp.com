import { useEffect, useState } from 'react';
import { recordHoneypotHit, type HoneypotGuardRecord } from '../utils/honeypotGuard';

interface HoneypotSandboxPageProps {
  pathname: string;
}

const DUMMY_ARCHIVE_STUBS = [
  {
    id: 'ARC-1042',
    title: 'אינדקס תחזוקה תקופתי — אצווה 04',
    summary: 'רשומת מערכת סטטית לצורכי ניטור תעבורה אוטומטית ובקרת עומסים.',
  },
  {
    id: 'ARC-1089',
    title: 'מטמון תצוגה פנימי — ארכיון ארעי',
    summary: 'עמוד דמה סטטי שאינו מכיל מידע משתמשים, הודעות פרטיות או תוכן קהילתי פעיל.',
  },
  {
    id: 'ARC-1124',
    title: 'רשומת אימות קצב בקשות — סביבת דמה',
    summary: 'גישה ישירה לנתיב זה מוגבלת בהתאם למדיניות robots.txt של האתר.',
  },
] as const;

/**
 * Harmless static decoy sandbox rendered when an automated bot follows
 * a hidden honeypot link (disallowed in robots.txt).
 * Keeps real portal state, auth, and backend APIs completely untouched.
 */
export function HoneypotSandboxPage({ pathname }: HoneypotSandboxPageProps) {
  const [record, setRecord] = useState<HoneypotGuardRecord | null>(null);

  useEffect(() => {
    const updated = recordHoneypotHit('hidden_route', pathname);
    setRecord(updated);

    // Ensure strict noindex, nofollow meta while this decoy page is active
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const previousContent = meta?.getAttribute('content') ?? null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow, noarchive');
    document.title = 'ארכיון מערכת | chatfxp.com';

    return () => {
      if (meta && previousContent !== null) {
        meta.setAttribute('content', previousContent);
      }
    };
  }, [pathname]);

  return (
    <div
      dir="rtl"
      lang="he"
      className="min-h-dvh bg-[#071611] text-emerald-50 flex flex-col items-center justify-center p-6"
    >
      <main className="w-full max-w-xl rounded-2xl bg-[#0b231b] border border-emerald-500/25 p-6 space-y-5 shadow-xl">
        <header className="space-y-1.5 border-b border-emerald-500/20 pb-4">
          <p className="text-xs font-mono text-emerald-300/80">STATUS 200 · STATIC SANDBOX</p>
          <h1 className="text-xl font-extrabold text-white">
            ארכיון מערכת סטטי (סביבת בדיקה)
          </h1>
          <p className="text-xs text-emerald-100/75 leading-relaxed">
            נתיב זה אינו חלק מהפורטל הציבורי של chatfxp.com ומוחרג מאינדוקס בקובץ robots.txt.
            {record ? ` (סשן מסומן · הגבלת קצב פעילה)` : ''}
          </p>
        </header>

        <section className="space-y-3" aria-label="רשומות דמה">
          {DUMMY_ARCHIVE_STUBS.map((stub) => (
            <article
              key={stub.id}
              className="rounded-xl bg-[#071913] border border-emerald-500/15 p-3.5 space-y-1"
            >
              <div className="text-[11px] font-mono text-emerald-400/75">{stub.id}</div>
              <h2 className="text-sm font-bold text-emerald-50">{stub.title}</h2>
              <p className="text-xs text-emerald-100/70">{stub.summary}</p>
            </article>
          ))}
        </section>

        <footer className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
          <span className="text-emerald-200/70">מבקרים אנושיים? חזרו לעמוד הראשי:</span>
          <a
            href="/"
            className="px-3.5 py-1.5 rounded-lg bg-[#0f5e43] hover:bg-[#137353] text-white font-bold transition-colors"
          >
            לפורטל chatfxp
          </a>
        </footer>
      </main>
    </div>
  );
}
