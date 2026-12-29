import { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Globe, Users } from 'lucide-react';
import {
  AGE_META,
  ORIGIN_META,
  type AuthorAnalyticsSummary,
} from '../hooks/usePostAnalytics';
import type { PortalPost, PostStat } from '../types/portal';
import { PostViewStatsPill } from './PostViewStatsPill';

interface PostAnalyticsBadgeProps {
  post: PortalPost;
  stat: PostStat;
  onRecordView?: (post: PortalPost) => void;
  compact?: boolean;
}

export function PostAnalyticsBadge({
  post,
  stat,
  onRecordView,
  compact = false,
}: PostAnalyticsBadgeProps) {
  const [open, setOpen] = useState(false);

  const totalOrigins =
    stat.originCenter +
    stat.originNorth +
    stat.originJerusalem +
    stat.originSouth +
    stat.originAbroad;
  const totalAges =
    stat.age14_18 + stat.age18_21 + stat.age21_25 + stat.age25_34 + stat.age35Plus;

  const engagementPct =
    stat.viewsCount > 0
      ? Math.min(100, Math.round((((post.likesCount || 0) + (post.commentsCount || 0)) / stat.viewsCount) * 1000) / 10)
      : 0;

  const handleToggle = () => {
    if (!open && onRecordView) {
      onRecordView(post);
    }
    setOpen((v) => !v);
  };

  return (
    <div className="inline-flex flex-col items-start max-w-full">
      <div className="inline-flex items-center flex-wrap gap-x-2 gap-y-0.5">
        <PostViewStatsPill post={post} />
        <span aria-hidden="true" className="text-[10.5px] text-slate-300 dark:text-slate-700">
          ·
        </span>
        <button
          type="button"
          onClick={handleToggle}
          title="פירוט אזורים וגילאי צופים"
          aria-expanded={open}
          className={`inline-flex items-center gap-1 text-[10.5px] transition-colors duration-100 whitespace-nowrap hover:underline underline-offset-2 ${
            open
              ? 'text-[var(--theme-accent-text)] font-medium'
              : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <BarChart3 className="w-3 h-3 opacity-70 shrink-0" />
          {!compact && <span>{open ? 'הסתר פילוח אזורי' : 'פילוח אזורי'}</span>}
        </button>
      </div>

      {open && (
        <div className="mt-2 w-full min-w-[260px] sm:min-w-[360px] rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1412] p-3 text-right space-y-2.5">
          {/* Top Metric Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80 dark:border-slate-800">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-900 dark:text-slate-100">
              <BarChart3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>סטטיסטיקות חשיפה לפוסט</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>{stat.viewsCount.toLocaleString('he-IL')} צפיות</span>
              <span aria-hidden="true">·</span>
              <span>{engagementPct}% מעורבות</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Viewer Origin ("מאיפה צפו") */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                <Globe className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                <span>מאיפה צפו (אזורים)</span>
              </div>
              <div className="space-y-1">
                {ORIGIN_META.map((item) => {
                  const val = stat[item.key] || 0;
                  const pct = totalOrigins > 0 ? Math.round((val / totalOrigins) * 100) : 0;
                  return (
                    <div key={item.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-600 dark:text-slate-300 truncate">{item.labelHe}</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {pct}% ({val.toLocaleString('he-IL')})
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-[1px] bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${item.color} transition-all duration-150`}
                          style={{ width: `${Math.max(pct, val > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Viewer Age Distribution ("גילאי צופים") */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                <Users className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                <span>גילאי הצופים</span>
              </div>
              <div className="space-y-1">
                {AGE_META.map((item) => {
                  const val = stat[item.key] || 0;
                  const pct = totalAges > 0 ? Math.round((val / totalAges) * 100) : 0;
                  return (
                    <div key={item.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-600 dark:text-slate-300 truncate">{item.labelHe}</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {pct}% ({val.toLocaleString('he-IL')})
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-[1px] bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${item.color} transition-all duration-150`}
                          style={{ width: `${Math.max(pct, val > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface UserPostStatsCardProps {
  titleHe: string;
  summary: AuthorAnalyticsSummary;
  defaultOpen?: boolean;
}

export function UserPostStatsCard({
  titleHe,
  summary,
  defaultOpen = false,
}: UserPostStatsCardProps) {
  const [expanded, setExpanded] = useState(defaultOpen);

  const totalOriginViews = Object.values(summary.origins).reduce((a, b) => a + b, 0);
  const totalAgeViews = Object.values(summary.ages).reduce((a, b) => a + b, 0);

  const topOrigin = ORIGIN_META.reduce(
    (best, cur) => ((summary.origins[cur.key] || 0) > (summary.origins[best.key] || 0) ? cur : best),
    ORIGIN_META[0],
  );
  const topAge = AGE_META.reduce(
    (best, cur) => ((summary.ages[cur.key] || 0) > (summary.ages[best.key] || 0) ? cur : best),
    AGE_META[0],
  );

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-right hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{titleHe}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            · {summary.totalViews.toLocaleString('he-IL')} צפיות · {summary.totalPosts} פוסטים
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="hidden sm:inline">
            מוביל: <strong className="text-slate-800 dark:text-slate-200">{topOrigin.labelHe}</strong> ·{' '}
            <strong className="text-slate-800 dark:text-slate-200">{topAge.labelHe}</strong>
          </span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
          {/* KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">סה״כ צפיות</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                {summary.totalViews.toLocaleString('he-IL')}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">שיעור מעורבות</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-blue-600 dark:text-blue-400">
                {summary.engagementPct}%
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">אזור צפייה מוביל</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {topOrigin.labelHe}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">קבוצת גיל מובילה</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {topAge.labelHe}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                מאיפה מגיעים הצופים שלך
              </h4>
              {ORIGIN_META.map((item) => {
                const count = summary.origins[item.key] || 0;
                const pct = totalOriginViews > 0 ? Math.round((count / totalOriginViews) * 100) : 0;
                return (
                  <div key={item.key} className="space-y-0.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">{item.labelHe}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {pct}% ({count.toLocaleString('he-IL')})
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                פילוח גילאי צופים
              </h4>
              {AGE_META.map((item) => {
                const count = summary.ages[item.key] || 0;
                const pct = totalAgeViews > 0 ? Math.round((count / totalAgeViews) * 100) : 0;
                return (
                  <div key={item.key} className="space-y-0.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">{item.labelHe}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {pct}% ({count.toLocaleString('he-IL')})
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {summary.topPost && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">
                הפוסט הנצפה ביותר: <strong className="text-slate-900 dark:text-white">{summary.topPost.post.title}</strong>
              </span>
              <span className="font-mono tabular-nums font-bold text-blue-600 dark:text-blue-400 shrink-0">
                {summary.topPost.views.toLocaleString('he-IL')} צפיות
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
