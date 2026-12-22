import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';

interface LiveStoriesStripProps {
  currentUserProfile: PublicProfile | null;
  onOpenProfilePeek: (profile: PublicProfile) => void;
  onStartDirectChat: (uid: string, displayName: string, prompt?: string) => void;
  onStoryReactionXp?: (labelHe: string) => void;
}

interface StoryItem {
  id: string;
  profile: PublicProfile;
  captionHe: string;
  vibeEmoji: string;
  locationHe: string;
  gradientClass: string;
  minutesAgo: number;
  isMine?: boolean;
}

interface SavedUserStory {
  id: string;
  captionHe: string;
  vibeEmoji: string;
  gradientClass: string;
  createdAtMs: number;
}

const VIEWED_STORIES_KEY = 'chatfxp-viewed-stories-v1';
const MY_STORIES_KEY = 'chatfxp-my-stories-v1';
const STORY_REACTIONS_KEY = 'chatfxp-story-reactions-v1';

const STORY_GRADIENTS = [
  { id: 'emerald', label: 'ג׳ונגל', cls: 'from-[#083324] via-[#0f5e43] to-[#c79236]' },
  { id: 'sunset', label: 'שקיעה', cls: 'from-rose-600 via-orange-500 to-amber-400' },
  { id: 'nightlife', label: 'לילה', cls: 'from-indigo-950 via-fuchsia-700 to-rose-500' },
  { id: 'ocean', label: 'ים', cls: 'from-sky-900 via-blue-600 to-cyan-400' },
  { id: 'violet', label: 'וייב', cls: 'from-violet-900 via-purple-600 to-pink-500' },
] as const;

const STORY_VIBES = ['✨', '☕', '🌊', '🎉', '🎵', '🚀', '❤️', '🍕'] as const;
const QUICK_REACTIONS = ['🔥', '❤️', '😂', '😍', '👏'] as const;

const HEBREW_STORY_CAPTIONS: ReadonlyArray<{ captionHe: string; vibeEmoji: string }> = [
  { captionHe: 'קפה קר בשדרה ומתחילים את היום באנרגיה טובה ☀️ מי בסביבה?', vibeEmoji: '☕' },
  { captionHe: 'שקיעה מטורפת בים היום — אין על האוויר של אחה״צ 🌊', vibeEmoji: '🌊' },
  { captionHe: 'מתארגנים ליציאה הערב! איזה ליין הכי חם היום?', vibeEmoji: '🎉' },
  { captionHe: 'פלייליסט חדש באוזניות ועבודה על פרויקט מגניב 🚀', vibeEmoji: '🚀' },
  { captionHe: 'המלצה חמה: מצאתי פיצה מטורפת בשכונה, שווה כל ביס 🍕', vibeEmoji: '🍕' },
  { captionHe: 'שומע את המיקס החדש — מי שולח שיר שחייבים להכיר?', vibeEmoji: '🎵' },
  { captionHe: 'רגע של שקט לפני הטירוף של הסופ״ש ✨ מה התוכניות שלכם?', vibeEmoji: '✨' },
  { captionHe: 'חזרתי מאימון ערב — מרגיש כמו מיליון דולר 💪', vibeEmoji: '🔥' },
  { captionHe: 'בוקר טוב לקהילה! שיהיה לכולם יום מלא בשורות טובות ❤️', vibeEmoji: '❤️' },
  { captionHe: 'מישהו פה טס לתאילנד בקרוב? אוספת טיפים לאיים 🌴', vibeEmoji: '🌴' },
  { captionHe: 'עוד דיון מעניין בפורום — בואו להגיד מה דעתכם 💬', vibeEmoji: '💬' },
  { captionHe: 'בדרך לגג עם חברים, הווייב הערב 10/10 🥂', vibeEmoji: '🥂' },
  { captionHe: 'סוף סוף סיימתי משימה ענקית! זמן לחגוג קטנה 🎊', vibeEmoji: '🎊' },
  { captionHe: 'לילה טוב מתל אביב — מי עוד ער בצ׳אט? 🌙', vibeEmoji: '🌙' },
];

function loadViewedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VIEWED_STORIES_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadMyStories(): SavedUserStory[] {
  try {
    const raw = window.localStorage.getItem(MY_STORIES_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedUserStory[]) : [];
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return Array.isArray(parsed) ? parsed.filter((s) => s && s.createdAtMs > cutoff) : [];
  } catch {
    return [];
  }
}

function loadStoryReactions(): Record<string, Record<string, number>> {
  try {
    const raw = window.localStorage.getItem(STORY_REACTIONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, Record<string, number>>)
      : {};
  } catch {
    return {};
  }
}

export function LiveStoriesStrip({
  currentUserProfile,
  onOpenProfilePeek,
  onStartDirectChat,
  onStoryReactionXp,
}: LiveStoriesStripProps) {
  const [viewedIds, setViewedIds] = useState<string[]>(loadViewedIds);
  const [myStories, setMyStories] = useState<SavedUserStory[]>(loadMyStories);
  const [reactionsMap, setReactionsMap] =
    useState<Record<string, Record<string, number>>>(loadStoryReactions);

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [burstEmoji, setBurstEmoji] = useState<{ emoji: string; key: number } | null>(null);

  // Create-my-story modal state
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [draftCaption, setDraftCaption] = useState('');
  const [draftEmoji, setDraftEmoji] = useState<string>('✨');
  const [draftGradient, setDraftGradient] = useState<string>(STORY_GRADIENTS[0].cls);

  const stories: StoryItem[] = useMemo(() => {
    const userItems: StoryItem[] = myStories.map((s) => ({
      id: s.id,
      profile: currentUserProfile || {
        uid: 'guest-me',
        displayName: 'הסטורי שלי',
        handle: 'me',
        avatarUrl: '',
        bio: '',
        city: 'ישראל',
        topics: [],
        flowers: 0,
        postsCount: 0,
        datingActive: false,
        datingAge: 26,
        datingLookingFor: '',
        isDiscoverable: true,
        isOnline: true,
      },
      captionHe: s.captionHe,
      vibeEmoji: s.vibeEmoji,
      locationHe: currentUserProfile?.city || 'ישראל',
      gradientClass: s.gradientClass,
      minutesAgo: Math.max(1, Math.round((Date.now() - s.createdAtMs) / 60000)),
      isMine: true,
    }));

    const simItems: StoryItem[] = SYSTEM_SIMULATED_PROFILES_50.slice(0, 14).map((prof, idx) => {
      const tpl = HEBREW_STORY_CAPTIONS[idx % HEBREW_STORY_CAPTIONS.length];
      const grad = STORY_GRADIENTS[idx % STORY_GRADIENTS.length].cls;
      return {
        id: `sim-story-${prof.uid}`,
        profile: prof,
        captionHe: tpl.captionHe,
        vibeEmoji: tpl.vibeEmoji,
        locationHe: prof.city || 'ישראל',
        gradientClass: grad,
        minutesAgo: 4 + idx * 7,
      };
    });

    return [...userItems, ...simItems];
  }, [myStories, currentUserProfile]);

  const activeStory = viewerIndex !== null ? stories[viewerIndex] || null : null;

  const markViewed = (storyId: string) => {
    setViewedIds((prev) => {
      if (prev.includes(storyId)) return prev;
      const next = [...prev, storyId].slice(-60);
      try {
        window.localStorage.setItem(VIEWED_STORIES_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const openStoryAt = (idx: number) => {
    const item = stories[idx];
    if (!item) return;
    setViewerIndex(idx);
    setProgress(0);
    setReplyText('');
    markViewed(item.id);
  };

  // Auto-advance progress bar while viewer is open and not paused
  useEffect(() => {
    if (viewerIndex === null || paused || replyText.trim().length > 0) return;
    const stepMs = 65;
    const totalMs = 6500;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / totalMs) * 100;
        if (next >= 100) {
          if (viewerIndex + 1 < stories.length) {
            const nextIdx = viewerIndex + 1;
            setViewerIndex(nextIdx);
            const nextItem = stories[nextIdx];
            if (nextItem) markViewed(nextItem.id);
            return 0;
          }
          setViewerIndex(null);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [viewerIndex, paused, replyText, stories]);

  // Escape & arrow keys inside Story Viewer
  useEffect(() => {
    if (viewerIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowLeft' && viewerIndex + 1 < stories.length) openStoryAt(viewerIndex + 1);
      if (e.key === 'ArrowRight' && viewerIndex > 0) openStoryAt(viewerIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, stories]);

  const handleReactToStory = (story: StoryItem, emoji: string) => {
    setBurstEmoji({ emoji, key: Date.now() });
    setReactionsMap((prev) => {
      const curr = prev[story.id] || {};
      const next = {
        ...prev,
        [story.id]: { ...curr, [emoji]: (curr[emoji] || 0) + 1 },
      };
      try {
        window.localStorage.setItem(STORY_REACTIONS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    onStoryReactionXp?.(`הגבת ${emoji} לסטורי של ${story.profile.displayName}`);
  };

  const handleSendStoryReply = (e: FormEvent) => {
    e.preventDefault();
    if (!activeStory) return;
    const clean = replyText.trim();
    if (!clean) return;
    const shortCaption = activeStory.captionHe.slice(0, 38);
    const fullPrompt = `בתגובה לסטורי שלך ("${shortCaption}..."): ${clean}`;
    setReplyText('');
    setViewerIndex(null);
    onStartDirectChat(activeStory.profile.uid, activeStory.profile.displayName, fullPrompt);
  };

  const handlePublishMyStory = (e: FormEvent) => {
    e.preventDefault();
    const clean = draftCaption.trim().slice(0, 160);
    if (!clean) return;
    const created: SavedUserStory = {
      id: `my-story-${Date.now()}`,
      captionHe: clean,
      vibeEmoji: draftEmoji,
      gradientClass: draftGradient,
      createdAtMs: Date.now(),
    };
    setMyStories((prev) => {
      const next = [created, ...prev].slice(0, 5);
      try {
        window.localStorage.setItem(MY_STORIES_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setDraftCaption('');
    setCreatorOpen(false);
    onStoryReactionXp?.('הסטורי שלך עלה לאוויר ל-24 שעות! ✨');
  };

  return (
    <section
      aria-label="סטוריז חיים מהקהילה"
      className="bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl p-3 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#c79236]" />
          <h3 className="font-display text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
            סטוריז חיים מהקהילה
          </h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300">
            {stories.length} פעילים
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCreatorOpen(true)}
          className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>שתף סטורי</span>
        </button>
      </div>

      {/* Horizontal Story Cards Row */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1 snap-x">
        {/* Add My Story Tile */}
        <button
          type="button"
          onClick={() => setCreatorOpen(true)}
          className="snap-start shrink-0 w-[96px] sm:w-[106px] rounded-2xl overflow-hidden bg-[#f4f7f2] dark:bg-[#132922] border border-dashed border-[#0f5e43]/40 dark:border-emerald-500/40 hover:border-[#0f5e43] transition-all flex flex-col items-center justify-between p-2.5 text-center group"
        >
          <div className="relative mt-1">
            <UserAvatar
              src={currentUserProfile?.avatarUrl || ''}
              name={currentUserProfile?.displayName || 'את/ה'}
              size="md"
            />
            <span className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full theme-accent-btn border-2 border-white dark:border-[#132922] flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
              הסטורי שלי
            </div>
            <div className="text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              עדכון 24 ש׳
            </div>
          </div>
        </button>

        {/* Active Community Stories */}
        {stories.map((story, idx) => {
          const isViewed = viewedIds.includes(story.id);
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => openStoryAt(idx)}
              className={`snap-start shrink-0 w-[104px] sm:w-[114px] h-[142px] rounded-2xl overflow-hidden relative text-right p-2.5 flex flex-col justify-between bg-gradient-to-br ${story.gradientClass} shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all group`}
            >
              <div className="absolute inset-0 bg-black/15 group-hover:bg-black/5 transition-colors" />

              <div className="relative z-10 flex items-center justify-between gap-1">
                <div
                  className={`p-[2px] rounded-full ${
                    isViewed
                      ? 'bg-white/40'
                      : 'bg-gradient-to-tr from-[#e2b35b] via-emerald-400 to-rose-400'
                  }`}
                >
                  <div className="rounded-full bg-[#071310] p-[1px]">
                    <UserAvatar
                      src={story.profile.avatarUrl}
                      name={story.profile.displayName}
                      size="xs"
                    />
                  </div>
                </div>
                <span className="text-sm drop-shadow-sm">{story.vibeEmoji}</span>
              </div>

              <div className="relative z-10 space-y-0.5">
                <p className="text-[10px] text-white/95 font-semibold leading-snug line-clamp-2 drop-shadow-xs">
                  {story.captionHe}
                </p>
                <div className="text-[10.5px] font-extrabold text-white truncate drop-shadow-xs">
                  {story.isMine ? 'הסטורי שלך' : story.profile.displayName.split(' ')[0]}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── FULL STORY VIEWER MODAL (Portaled to body at z-[100] so it never bleeds behind cards) ── */}
      {activeStory && viewerIndex !== null && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`סטורי של ${activeStory.profile.displayName}`}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setViewerIndex(null)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={`relative w-full max-w-[410px] h-[min(640px,88dvh)] rounded-3xl overflow-hidden bg-gradient-to-br ${activeStory.gradientClass} text-white shadow-2xl border border-white/20 flex flex-col justify-between`}
          >
            {/* Top Progress Segments & Author Header */}
            <div className="p-4 space-y-3 bg-gradient-to-b from-black/55 via-black/20 to-transparent">
              <div className="flex items-center gap-1">
                {stories.slice(0, 12).map((s, i) => (
                  <div key={s.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-75"
                      style={{
                        width:
                          i < viewerIndex
                            ? '100%'
                            : i === viewerIndex
                              ? `${Math.min(100, progress)}%`
                              : '0%',
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!activeStory.isMine) {
                      setViewerIndex(null);
                      onOpenProfilePeek(activeStory.profile);
                    }
                  }}
                  className="flex items-center gap-2.5 min-w-0 text-right hover:opacity-90 transition-opacity"
                >
                  <UserAvatar
                    src={activeStory.profile.avatarUrl}
                    name={activeStory.profile.displayName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">
                      {activeStory.profile.displayName}
                    </div>
                    <div className="text-[11px] text-white/80 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{activeStory.locationHe}</span>
                      <span>·</span>
                      <span>לפני {activeStory.minutesAgo} דק׳</span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setViewerIndex(null)}
                  aria-label="סגור סטורי"
                  className="w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Center Story Card Body + Prev/Next Tap Zones */}
            <div className="relative flex-1 flex items-center justify-center px-6 text-center">
              {viewerIndex > 0 && (
                <button
                  type="button"
                  onClick={() => openStoryAt(viewerIndex - 1)}
                  aria-label="סטורי קודם"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              <div className="space-y-4 max-w-[300px]">
                <div className="text-5xl drop-shadow-md">{activeStory.vibeEmoji}</div>
                <p className="font-display text-xl sm:text-2xl font-extrabold leading-snug drop-shadow-sm">
                  {activeStory.captionHe}
                </p>
                {!activeStory.isMine && activeStory.profile.topics.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {activeStory.profile.topics.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-0.5 rounded-full bg-black/25 text-[11px] font-semibold"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {viewerIndex + 1 < stories.length && (
                <button
                  type="button"
                  onClick={() => openStoryAt(viewerIndex + 1)}
                  aria-label="סטורי הבא"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {burstEmoji && (
                <div
                  key={burstEmoji.key}
                  className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center animate-bounce text-4xl drop-shadow-lg"
                >
                  {burstEmoji.emoji}
                </div>
              )}
            </div>

            {/* Bottom Emoji Reactions & Direct DM Reply Bar */}
            <div className="p-4 space-y-3 bg-gradient-to-t from-black/75 via-black/45 to-transparent">
              <div className="flex items-center justify-center gap-2">
                {QUICK_REACTIONS.map((emoji) => {
                  const count = reactionsMap[activeStory.id]?.[emoji] || 0;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleReactToStory(activeStory, emoji)}
                      className="h-9 px-2.5 rounded-full bg-white/15 hover:bg-white/30 active:scale-110 transition-all inline-flex items-center gap-1 text-base"
                    >
                      <span>{emoji}</span>
                      {count > 0 && (
                        <span className="text-[11px] font-mono font-bold text-white/95">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {!activeStory.isMine ? (
                <form onSubmit={handleSendStoryReply} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={220}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`הגב בפרטי לסטורי של ${activeStory.profile.displayName.split(' ')[0]}...`}
                    className="flex-1 h-10 px-3.5 rounded-full bg-white/15 border border-white/30 text-xs text-white placeholder:text-white/75 focus:outline-none focus:bg-white/25"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    aria-label="שלח תגובה בפרטי"
                    className="h-10 w-10 rounded-full bg-[#e2b35b] hover:bg-amber-300 disabled:opacity-45 text-[#08251b] flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="text-center text-xs text-white/80 font-semibold">
                  הסטורי שלך גלוי ל-24 שעות · לחץ על אימוג׳י כדי להוסיף וייב
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* ── CREATE MY STORY MODAL (Portaled to body at z-[100]) ── */}
      {creatorOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="צור סטורי חדש"
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreatorOpen(false)}
        >
          <form
            dir="rtl"
            onSubmit={handlePublishMyStory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                פרסם סטורי חדש (24 שעות)
              </h3>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                aria-label="סגור"
                className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-[#132922] flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              {/* Live Story Preview */}
              <div
                className={`rounded-2xl p-6 min-h-[150px] bg-gradient-to-br ${draftGradient} text-white flex flex-col items-center justify-center text-center gap-2`}
              >
                <span className="text-3xl">{draftEmoji}</span>
                <p className="font-display text-base font-extrabold leading-snug">
                  {draftCaption.trim() || 'מה קורה איתך עכשיו? כתוב/י סטורי קצר...'}
                </p>
              </div>

              <textarea
                rows={2}
                maxLength={160}
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
                placeholder="שתף מחשבה, מקום מגניב או הזמנה ליציאה..."
                className="w-full rounded-xl px-3 py-2 bg-[#f4f6f2] dark:bg-[#132922] border border-transparent focus:border-[#0f5e43] text-xs text-slate-900 dark:text-white focus:outline-none resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {STORY_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setDraftGradient(g.cls)}
                      title={g.label}
                      className={`w-6 h-6 rounded-full bg-gradient-to-br ${g.cls} ${
                        draftGradient === g.cls ? 'ring-2 ring-offset-2 ring-[#0f5e43]' : ''
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {STORY_VIBES.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setDraftEmoji(emoji)}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-colors ${
                        draftEmoji === emoji
                          ? 'bg-[#0f5e43]/15 ring-1 ring-[#0f5e43]'
                          : 'hover:bg-slate-100 dark:hover:bg-[#132922]'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreatorOpen(false)}
                  className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-[#132922] text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={!draftCaption.trim()}
                  className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-extrabold disabled:opacity-45"
                >
                  פרסם סטורי
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </section>
  );
}
