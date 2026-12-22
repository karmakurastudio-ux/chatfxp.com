import { useState } from 'react';
import { Bookmark, Check, Link2, MessageCircle, Send, Share2, ThumbsUp } from 'lucide-react';
import { useChatContext } from '../contexts/ChatContext';
import { useSocialContext, type ReactionType } from '../contexts/SocialContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PortalPost } from '../types/portal';

const REACTIONS: ReadonlyArray<{ id: ReactionType; emoji: string; labelHe: string }> = [
  { id: 'like', emoji: '👍', labelHe: 'לייק' },
  { id: 'love', emoji: '❤️', labelHe: 'אהבה' },
  { id: 'haha', emoji: '😂', labelHe: 'חהחה' },
  { id: 'wow', emoji: '😮', labelHe: 'וואו' },
  { id: 'applause', emoji: '👏', labelHe: 'כפיים' },
];

interface PostReactionBarProps {
  post: PortalPost;
  isLikedFallback: boolean;
  onLikePost?: (postId: string) => void;
  onOpenPost: (post: PortalPost) => void;
  onSharePost?: (post: PortalPost) => void;
}

export function PostReactionBar({
  post,
  isLikedFallback,
  onLikePost,
  onOpenPost,
  onSharePost,
}: PostReactionBarProps) {
  const { postReactions, setPostReaction, isPostSaved, toggleSavePost } = useSocialContext();
  const { openDirectChat } = useChatContext();
  const [trayOpen, setTrayOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectedReaction = postReactions[post.id] || (isLikedFallback ? 'like' : null);
  const activeMeta = REACTIONS.find((r) => r.id === selectedReaction) || null;
  const saved = isPostSaved(post.id);
  const displayLikes = post.likesCount + (postReactions[post.id] && !isLikedFallback ? 1 : 0);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?subsite=${encodeURIComponent(post.subsite)}&post=${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setShareOpen(false);
      }, 1200);
    } catch {
      setShareOpen(false);
    }
  };

  const handleShareToDm = () => {
    const recipient = SYSTEM_SIMULATED_PROFILES_50.find((p) => p.isOnline) || SYSTEM_SIMULATED_PROFILES_50[0];
    openDirectChat({
      uid: recipient.uid,
      name: recipient.displayName,
      avatarUrl: recipient.avatarUrl,
      city: recipient.city,
      isOnline: recipient.isOnline,
      initialMessage: `שווה קריאה: "${post.title}"`,
    });
    setShareOpen(false);
  };

  return (
    <div className="px-4 py-2 border-t border-[#ecefe8] dark:border-[#193028] flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 relative">
      <div className="flex items-center gap-1">
        {/* Hoverable 5-Reaction Bar */}
        <div
          className="relative"
          onMouseEnter={() => setTrayOpen(true)}
          onMouseLeave={() => setTrayOpen(false)}
        >
          {trayOpen && (
            <div className="milk-glass-drawer absolute bottom-9 right-0 z-30 flex items-center gap-1 px-2 py-1 rounded-full border border-white/70 dark:border-emerald-200/20 shadow-xl">
              {REACTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    const next = selectedReaction === r.id ? null : r.id;
                    setPostReaction(post.id, next);
                    if (r.id === 'like' || (!selectedReaction && next)) onLikePost?.(post.id);
                    setTrayOpen(false);
                  }}
                  title={r.labelHe}
                  aria-label={r.labelHe}
                  className="w-8 h-8 rounded-full hover:scale-125 transition-transform flex items-center justify-center text-base"
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              const next = selectedReaction ? null : 'like';
              setPostReaction(post.id, next);
              onLikePost?.(post.id);
            }}
            className={`h-8 px-3 rounded-xl inline-flex items-center gap-1.5 font-semibold transition-colors ${
              selectedReaction
                ? 'text-[#0f5e43] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50'
                : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
            }`}
          >
            {activeMeta ? (
              <span className="text-sm leading-none">{activeMeta.emoji}</span>
            ) : (
              <ThumbsUp className="w-3.5 h-3.5" />
            )}
            <span className="font-mono tabular-nums">{displayLikes}</span>
            <span className="hidden sm:inline">{activeMeta ? activeMeta.labelHe : 'לייק'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenPost(post)}
          className="h-8 px-3 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] inline-flex items-center gap-1.5 font-semibold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span className="font-mono tabular-nums">{post.commentsCount}</span>
          <span className="hidden sm:inline">תגובות</span>
        </button>

        {/* Share Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShareOpen((v) => !v)}
            className="h-8 px-3 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] inline-flex items-center gap-1.5 font-semibold transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">שתף</span>
          </button>

          {shareOpen && (
            <div className="milk-glass-drawer absolute bottom-9 right-0 z-30 w-44 rounded-xl border border-white/70 dark:border-emerald-200/20 shadow-xl p-1 space-y-0.5">
              <button
                type="button"
                onClick={handleShareToDm}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Send className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300" />
                <span>שלח בהודעה פרטית</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copied ? 'הקישור הועתק!' : 'העתק קישור'}</span>
              </button>
              {onSharePost && (
                <button
                  type="button"
                  onClick={() => {
                    onSharePost(post);
                    setShareOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>שיתוף חיצוני</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => toggleSavePost(post.id)}
          title={saved ? 'הסר מהמגירה שלי' : 'שמור למגירה שלי'}
          aria-label={saved ? 'הסר מהשמורים' : 'שמור למגירה שלי'}
          className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
            saved
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
              : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922] text-slate-500'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => onOpenPost(post)}
          className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 whitespace-nowrap"
        >
          קרא עוד
        </button>
      </div>
    </div>
  );
}
