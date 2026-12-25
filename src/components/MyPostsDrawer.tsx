import { useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SUBSITES, type PortalPost, type PostStat } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';

interface MyPostsDrawerProps {
  open: boolean;
  currentUid: string | null;
  posts: PortalPost[];
  postStatsById?: Record<string, PostStat>;
  onClose: () => void;
  onRequestAuth: () => void;
  onOpenNewPost: () => void;
  onJumpToPost: (post: PortalPost) => void;
  onUpdatePost: (
    postId: string,
    updates: {
      title: string;
      body: string;
      category: string;
      city: string;
      price: number;
      imageUrl: string;
    },
  ) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
}

export function MyPostsDrawer({
  open,
  currentUid,
  posts,
  postStatsById = {},
  onClose,
  onRequestAuth,
  onOpenNewPost,
  onJumpToPost,
  onUpdatePost,
  onDeletePost,
}: MyPostsDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!open) return null;

  const myPosts = currentUid ? posts.filter((p) => p.authorId === currentUid) : [];

  const getSubsiteLabel = (subsiteId: string) =>
    SUBSITES.find((s) => s.id === subsiteId)?.shortLabelHe || subsiteId;

  const startEdit = (post: PortalPost) => {
    setEditingId(post.id);
    setDraftTitle(post.title);
    setDraftBody(post.body);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (post: PortalPost) => {
    if (draftTitle.trim().length < 2) return;
    setSaving(true);
    try {
      await onUpdatePost(post.id, {
        title: draftTitle.trim().slice(0, 140),
        body: draftBody.trim().slice(0, 2500),
        category: post.category,
        city: post.city,
        price: post.price,
        imageUrl: post.imageUrl,
      });
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-posts-title"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 pb-16 sm:pb-3"
    >
      <div className="milk-glass-drawer w-full max-w-2xl max-h-[85dvh] border rounded-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="my-posts-title"
              className="text-base font-display font-bold text-slate-900 dark:text-white"
            >
              הפוסטים שלי · ניהול ועריכה ({myPosts.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              צפה, ערוך או מחק כל פוסט שפרסמת בכל מרחבי הפורטל במקום אחד
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNewPost();
              }}
              className="h-8 px-3 rounded-lg bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>פוסט חדש</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור ניהול פוסטים"
              className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {!currentUid ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                התחברו עם Google כדי לנהל, לערוך ולעקוב אחרי צפיות בכל הפוסטים שלכם.
              </p>
              <button
                type="button"
                onClick={onRequestAuth}
                className="h-9 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold transition-colors"
              >
                כניסה עם Google
              </button>
            </div>
          ) : myPosts.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                עדיין לא פרסמת פוסטים בחשבון הזה.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewPost();
                }}
                className="h-9 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>פתח את הפוסט הראשון שלך</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {myPosts.map((post) => {
                const isEditing = editingId === post.id;
                const views = postStatsById[post.id]?.viewsCount ?? 0;
                return (
                  <li key={post.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    {isEditing ? (
                      <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          maxLength={140}
                          className="w-full h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
                          placeholder="כותרת הפוסט"
                        />
                        <textarea
                          value={draftBody}
                          onChange={(e) => setDraftBody(e.target.value)}
                          rows={4}
                          maxLength={2500}
                          className="w-full p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 resize-y"
                          placeholder="תוכן הפוסט"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="h-8 px-3 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                          >
                            ביטול
                          </button>
                          <button
                            type="button"
                            disabled={saving || draftTitle.trim().length < 2}
                            onClick={() => void handleSaveEdit(post)}
                            className="h-8 px-3.5 rounded-lg bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{saving ? 'שומר...' : 'שמור שינויים'}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#0f5e43] dark:text-emerald-400">
                              {getSubsiteLabel(post.subsite)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {post.body}
                          </p>
                          <div className="pt-1 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              {views.toLocaleString('he-IL')}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5" />
                              {post.likesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" />
                              {post.commentsCount}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToPost(post);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>פתח</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(post)}
                            className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-slate-700 dark:text-slate-200 hover:text-amber-700 dark:hover:text-amber-400 text-xs font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>ערוך</span>
                          </button>
                          {confirmDeleteId === post.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeletePost(post.id);
                                setConfirmDeleteId(null);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                            >
                              אשר מחיקה
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(post.id)}
                              aria-label="מחק פוסט"
                              className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
