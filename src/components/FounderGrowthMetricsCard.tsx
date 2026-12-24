import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw, Share2, Users } from 'lucide-react';
import { auth } from '../firebase';

interface GrowthStatsResponse {
  ok: boolean;
  totals: {
    visits: number;
    signups: number;
    firstPosts: number;
    returnsDay7: number;
    invitesCreated: number;
    invitesOpened: number;
    invitesConverted: number;
    unsubscribedCount: number;
  };
  bySource: Record<string, number>;
  byDevice: Record<string, number>;
  topPages: Array<{ path: string; visits: number }>;
  daily: Array<{ day: string; visits: number; signups: number; invites: number }>;
}

/**
 * Founder/Admin-only growth funnel metrics card backed by real GET /api/growth/stats.
 * Displays zero fake/mock numbers — shows exact server totals or an honest empty state.
 */
export const FounderGrowthMetricsCard: React.FC = () => {
  const [stats, setStats] = useState<GrowthStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      if (!token) {
        setError('נדרשת התחברות מנהל מאומתת.');
        return;
      }
      const res = await fetch('/api/growth/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setError(res.status === 403 ? 'אין הרשאת מנהל לצפייה בנתוני צמיחה.' : 'טעינת הנתונים נכשלה.');
        return;
      }
      const data = (await res.json()) as GrowthStatsResponse;
      if (data.ok) setStats(data);
    } catch {
      setError('שגיאת חיבור לשרת הנתונים.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const totals = stats?.totals;

  return (
    <section
      dir="rtl"
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              מדדי צמיחה ומשפך המרה (נתוני אמת)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ביקורים, הרשמות, פוסט ראשון, חזרה אחרי 7 ימים והזמנות חברים — ללא עוגיות צד ג׳.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadStats}
          disabled={loading}
          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          רענן
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 font-semibold">
          {error}
        </div>
      )}

      {totals && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 p-3">
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold">ביקורים</div>
              <div className="text-xl font-extrabold tabular-nums text-slate-950 dark:text-white">{totals.visits}</div>
            </div>
            <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900 p-3">
              <div className="text-[11px] text-sky-800 dark:text-sky-300 font-semibold">הרשמות</div>
              <div className="text-xl font-extrabold tabular-nums text-slate-950 dark:text-white">{totals.signups}</div>
            </div>
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900 p-3">
              <div className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">פוסט ראשון</div>
              <div className="text-xl font-extrabold tabular-nums text-slate-950 dark:text-white">{totals.firstPosts}</div>
            </div>
            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900 p-3">
              <div className="text-[11px] text-indigo-800 dark:text-indigo-300 font-semibold">חזרה ביום 7</div>
              <div className="text-xl font-extrabold tabular-nums text-slate-950 dark:text-white">{totals.returnsDay7}</div>
            </div>
            <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900 p-3 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-rose-800 dark:text-rose-300 font-semibold">הזמנות שהומרו</div>
              <div className="text-xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                {totals.invitesConverted}
                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                  / {totals.invitesCreated}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
              <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-emerald-700" />
                מקורות תנועה ומכשירים
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">
                <span>אורגני: <strong className="tabular-nums">{stats.bySource.organic ?? 0}</strong></span>
                <span>WhatsApp: <strong className="tabular-nums">{stats.bySource.whatsapp ?? 0}</strong></span>
                <span>הזמנות: <strong className="tabular-nums">{stats.bySource.invite ?? 0}</strong></span>
                <span>ישיר: <strong className="tabular-nums">{stats.bySource.direct ?? 0}</strong></span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300 pt-1">
                <span>מובייל: <strong className="tabular-nums">{stats.byDevice.mobile ?? 0}</strong></span>
                <span>דסקטופ: <strong className="tabular-nums">{stats.byDevice.desktop ?? 0}</strong></span>
                <span>הסרות מדיג׳סט: <strong className="tabular-nums">{totals.unsubscribedCount}</strong></span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
              <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-700" />
                דפי נחיתה מובילים
              </div>
              {stats.topPages.length === 0 ? (
                <p className="text-slate-500">טרם נאספו ביקורים.</p>
              ) : (
                <ul className="space-y-1">
                  {stats.topPages.map((p) => (
                    <li key={p.path} className="flex items-center justify-between gap-2">
                      <span dir="ltr" className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                        {p.path}
                      </span>
                      <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {p.visits}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
