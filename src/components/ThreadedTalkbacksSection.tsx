import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Flag,
  Link2,
  MessageSquare,
  PenLine,
  Send,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { ThreadedTalkbackItem } from '../types/portalSuite';

interface ThreadedTalkbacksSectionProps {
  contextKey: string;
  contextTitleHe: string;
  shareUrl?: string;
  currentUserName: string;
  currentUserCity: string;
  seedComments?: ThreadedTalkbackItem[];
  onNotify: (msg: string) => void;
  onSelectAuthor?: (authorName: string) => void;
}

function buildDefaultSeed(contextKey: string, contextTitleHe: string): ThreadedTalkbackItem[] {
  return [
    {
      id: `${contextKey}-t1`,
      parentId: null,
      authorName: 'נועה לוי',
      authorCity: 'תל אביב',
      createdAtHe: 'לפני 14 דק׳',
      titleHe: `בדיוק מה שחיפשתי הבוקר על ${contextTitleHe}!`,
      bodyHe:
        'איזה סידור נקי ונוח, בלי פרסומות קופצות ובלי עומס. שמור לי במועדפים ואני משתפת בקבוצה המשפחתית.',
      likes: 18,
      dislikes: 1,
    },
    {
      id: `${contextKey}-t1-r1`,
      parentId: `${contextKey}-t1`,
      authorName: 'עומר כהן',
      authorCity: 'חיפה',
      createdAtHe: 'לפני 9 דק׳',
      titleHe: 'מסכים לגמרי (ל״ת)',
      bodyHe: '',
      likes: 7,
      dislikes: 0,
    },
    {
      id: `${contextKey}-t2`,
      parentId: null,
      authorName: 'תמר גולן',
      authorCity: 'באר שבע',
      createdAtHe: 'לפני 32 דק׳',
      titleHe: 'אהבתי במיוחד את ההתאמה לפי עיר ואת הזמינות המיידית',
      bodyHe:
        'כיף לראות מידע מדויק בעברית שעובד מהר גם מהטלפון. ממליצה לכולם לבדוק גם את הכלים ב״חשוב לדעת״.',
      likes: 11,
      dislikes: 0,
      isAiWorker: true,
    },
    {
      id: `${contextKey}-t3`,
      parentId: null,
      authorName: 'איתי שפירא',
      authorCity: 'ירושלים',
      createdAtHe: 'לפני שעה',
      titleHe: 'שאפו על העיצוב והקריאות! (ל״ת)',
      bodyHe: '',
      likes: 6,
      dislikes: 0,
    },
  ];
}

export const ThreadedTalkbacksSection: React.FC<ThreadedTalkbacksSectionProps> = ({
  contextKey,
  contextTitleHe,
  shareUrl,
  currentUserName,
  currentUserCity,
  seedComments,
  onNotify,
  onSelectAuthor,
}) => {
  const [comments, setComments] = useState<ThreadedTalkbackItem[]>(() =>
    seedComments && seedComments.length > 0
      ? seedComments
      : buildDefaultSeed(contextKey, contextTitleHe),
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set([`${contextKey}-t1`]));
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Lightweight Typo / Error Feedback Modal ("מצאתם טעות לשון?")
  const [typoModalOpen, setTypoModalOpen] = useState(false);
  const [typoText, setTypoText] = useState('');
  const [typoSuggestion, setTypoSuggestion] = useState('');

  const topLevel = useMemo(() => comments.filter((c) => c.parentId === null), [comments]);
  const repliesByParent = useMemo(() => {
    const map = new Map<string, ThreadedTalkbackItem[]>();
    for (const item of comments) {
      if (!item.parentId) continue;
      const list = map.get(item.parentId) || [];
      list.push(item);
      map.set(item.parentId, list);
    }
    return map;
  }, [comments]);

  const allExpanded = useMemo(
    () => topLevel.length > 0 && topLevel.every((c) => expandedIds.has(c.id)),
    [topLevel, expandedIds],
  );

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(comments.map((c) => c.id)));
    }
  };

  const toggleOne = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleVote = (id: string, kind: 'like' | 'dislike') => {
    setComments((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              likes: kind === 'like' ? c.likes + 1 : c.likes,
              dislikes: kind === 'dislike' ? c.dislikes + 1 : c.dislikes,
            }
          : c,
      ),
    );
  };

  const handleReportInappropriate = (id: string) => {
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, reported: true } : c)));
    onNotify('התגובה סומנה לבדיקת מערכת המודרציה. תודה על השמירה על השיח!');
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title) {
      onNotify('יש להזין כותרת לתגובה לפני השליחה');
      return;
    }
    const newItem: ThreadedTalkbackItem = {
      id: `tb-${Date.now().toString(36)}`,
      parentId: replyingToId,
      authorName: currentUserName || 'אורח/ת בקהילה',
      authorCity: (currentUserCity || 'ישראל').split('-')[0],
      createdAtHe: 'עכשיו',
      titleHe: title,
      bodyHe: body,
      likes: 1,
      dislikes: 0,
    };
    setComments((prev) => [newItem, ...prev]);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(newItem.id);
      if (replyingToId) next.add(replyingToId);
      return next;
    });
    setDraftTitle('');
    setDraftBody('');
    setReplyingToId(null);
    onNotify('התגובה פורסמה בהצלחה!');
  };

  const handleCopyLink = () => {
    const targetUrl = shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://chatfxp.com');
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(targetUrl).catch(() => {});
    }
    setCopiedLink(true);
    onNotify('הקישור הועתק');
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleSubmitTypo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typoText.trim()) return;
    try {
      const key = 'chatfxp-typo-reports-v1';
      const existing = JSON.parse(window.localStorage.getItem(key) || '[]') as unknown[];
      existing.unshift({
        contextKey,
        contextTitleHe,
        excerpt: typoText.trim().slice(0, 240),
        suggestion: typoSuggestion.trim().slice(0, 240),
        createdAt: new Date().toISOString(),
      });
      window.localStorage.setItem(key, JSON.stringify(existing.slice(0, 30)));
    } catch {
      // Ignore storage errors
    }
    setTypoText('');
    setTypoSuggestion('');
    setTypoModalOpen(false);
    onNotify('תודה! הדיווח על טעות הלשון הועבר לעורכי המערכת.');
  };

  return (
    <section
      dir="rtl"
      aria-label="תגובות ודיון קהילתי"
      className="mt-6 rounded-2xl bg-white/92 dark:bg-[#0b1c17]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1d372e] p-4 sm:p-5 space-y-4"
    >
      {/* Header Row: Title, Count, Expand/Collapse All, Quick Copy Link, Typo Report */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-emerald-900/50">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            תגובות ({comments.length})
          </h3>
          <button
            type="button"
            onClick={handleToggleExpandAll}
            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#122921] text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white transition-colors inline-flex items-center gap-1"
          >
            {allExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{allExpanded ? 'סגור הכל' : 'פתח הכל'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTypoModalOpen(true)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10 inline-flex items-center gap-1 transition-colors"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>מצאתם טעות לשון?</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              copiedLink
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-[#122921] text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white'
            }`}
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'הקישור הועתק' : 'העתק קישור'}</span>
          </button>
        </div>
      </div>

      {/* Add Comment / Reply Composer */}
      <form onSubmit={handleSubmitComment} className="space-y-2">
        {replyingToId && (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200">
            <span>מגיב/ה לתגובה קיימת בשרשור</span>
            <button
              type="button"
              onClick={() => setReplyingToId(null)}
              className="text-xs font-bold hover:underline"
            >
              בטל תגובה ישירה
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            maxLength={120}
            placeholder="כותרת לתגובה (אפשר להשאיר תוכן ריק לתגובת ל״ת)..."
            className="sm:col-span-5 h-10 px-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f231c] border border-slate-200/80 dark:border-emerald-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
          />
          <input
            type="text"
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            maxLength={600}
            placeholder="תוכן התגובה (אופציונלי)..."
            className="sm:col-span-5 h-10 px-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f231c] border border-slate-200/80 dark:border-emerald-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0d4f38] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>שלח תגובה</span>
          </button>
        </div>
      </form>

      {/* Threaded List */}
      <div className="divide-y divide-slate-200/70 dark:divide-emerald-900/50">
        {topLevel.map((item, idx) => {
          const replies = repliesByParent.get(item.id) || [];
          const hasBody = item.bodyHe.trim().length > 0;
          const isOpen = expandedIds.has(item.id);

          return (
            <div key={item.id} className="py-3 first:pt-1 last:pb-1">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleOne(item.id)}
                  className="flex-1 text-right min-w-0 group"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      #{topLevel.length - idx}
                    </span>
                    {/* Visual indicator: filled circle for full body vs hollow ring for empty body (ל״ת) */}
                    <span
                      title={hasBody ? 'תגובה עם תוכן מלא' : 'כותרת בלבד (ללא תוכן)'}
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        hasBody
                          ? 'bg-[#0f5e43] dark:bg-emerald-400'
                          : 'border-2 border-slate-400 dark:border-slate-500 bg-transparent'
                      }`}
                    />
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-[#0f5e43] dark:group-hover:text-emerald-300 transition-colors">
                      {item.titleHe}
                    </span>
                    {!hasBody && (
                      <span className="text-[10.5px] font-mono text-slate-400">(ל״ת)</span>
                    )}
                    {replies.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-[#0f5e43] dark:text-emerald-300 text-[10.5px] font-bold">
                        {replies.length} תגובות
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span
                      onClick={(e) => {
                        if (onSelectAuthor) {
                          e.stopPropagation();
                          onSelectAuthor(item.authorName);
                        }
                      }}
                      className={onSelectAuthor ? 'font-semibold hover:underline cursor-pointer' : 'font-semibold'}
                    >
                      {item.authorName}
                    </span>
                    <span>·</span>
                    <span>{item.authorCity}</span>
                    <span>·</span>
                    <span>{item.createdAtHe}</span>
                  </div>
                </button>

                {/* Inline Likes / Dislikes */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleVote(item.id, 'like')}
                    className="px-2 py-1 rounded-lg text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-700 inline-flex items-center gap-1"
                    title="בעד"
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>{item.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVote(item.id, 'dislike')}
                    className="px-2 py-1 rounded-lg text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 inline-flex items-center gap-1"
                    title="נגד"
                  >
                    <ThumbsDown className="w-3 h-3" />
                    <span>{item.dislikes}</span>
                  </button>
                </div>
              </div>

              {/* Expanded Body & Actions */}
              {isOpen && (
                <div className="mt-2.5 pr-5 space-y-2.5">
                  {hasBody && (
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 bg-[#f7f9f5] dark:bg-[#0e221b] rounded-xl p-3 border border-slate-200/60 dark:border-emerald-900/50">
                      {item.bodyHe}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setReplyingToId(item.id)}
                      className="text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      <CornerDownLeft className="w-3 h-3" />
                      <span>הגב לתגובה</span>
                    </button>

                    <button
                      type="button"
                      disabled={item.reported}
                      onClick={() => handleReportInappropriate(item.id)}
                      className={`inline-flex items-center gap-1 ${
                        item.reported
                          ? 'text-slate-400 cursor-default'
                          : 'text-rose-600 dark:text-rose-400 hover:underline'
                      }`}
                    >
                      <Flag className="w-3 h-3" />
                      <span>{item.reported ? 'דווח לבדיקה' : 'דווח כתגובה לא הולמת'}</span>
                    </button>
                  </div>

                  {/* Nested Replies */}
                  {replies.length > 0 && (
                    <div className="space-y-2 pt-1 pr-3 border-r-2 border-emerald-500/30">
                      {replies.map((reply) => {
                        const replyHasBody = reply.bodyHe.trim().length > 0;
                        return (
                          <div
                            key={reply.id}
                            className="p-2.5 rounded-xl bg-white/75 dark:bg-[#0d1f19] border border-slate-200/60 dark:border-emerald-900/40"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    replyHasBody
                                      ? 'bg-sky-500'
                                      : 'border border-slate-400 bg-transparent'
                                  }`}
                                />
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {reply.titleHe}
                                </span>
                                {!replyHasBody && (
                                  <span className="text-[10px] font-mono text-slate-400">(ל״ת)</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleVote(reply.id, 'like')}
                                className="text-[10.5px] font-mono text-slate-500 hover:text-emerald-600 inline-flex items-center gap-0.5 shrink-0"
                              >
                                <ThumbsUp className="w-3 h-3" />
                                <span>{reply.likes}</span>
                              </button>
                            </div>
                            {replyHasBody && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                {reply.bodyHe}
                              </p>
                            )}
                            <div className="mt-1 text-[10.5px] text-slate-400">
                              {reply.authorName} · {reply.authorCity} · {reply.createdAtHe}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Lightweight Typo / Error Feedback Modal ("מצאתם טעות לשון?") */}
      {typoModalOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="דיווח על טעות לשון או עובדה"
          className="fixed inset-0 z-[75] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitTypo}
            className="w-full max-w-md rounded-3xl milk-glass-drawer border border-white/80 dark:border-emerald-200/20 p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                <PenLine className="w-4 h-4 text-amber-600" />
                <span>מצאתם טעות לשון או מידע?</span>
              </h4>
              <button
                type="button"
                onClick={() => setTypoModalOpen(false)}
                aria-label="סגור"
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#112821] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              עזרו לנו לשמור על עברית מדויקת בעמוד <strong>{contextTitleHe}</strong>.
            </p>
            <textarea
              required
              rows={2}
              value={typoText}
              onChange={(e) => setTypoText(e.target.value)}
              placeholder="העתיקו או תארו את הטעות שמצאתם..."
              className="w-full p-2.5 rounded-xl bg-white/85 dark:bg-[#0f231c] border border-slate-200 dark:border-emerald-900/60 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={typoSuggestion}
              onChange={(e) => setTypoSuggestion(e.target.value)}
              placeholder="הצעה לתיקון (אופציונלי)"
              className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-[#0f231c] border border-slate-200 dark:border-emerald-900/60 text-xs text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setTypoModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                ביטול
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0f5e43] text-white text-xs font-bold"
              >
                שלח למערכת
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
