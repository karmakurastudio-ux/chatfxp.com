import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Briefcase,
  Check,
  Flower2,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useChatContext } from '../contexts/ChatContext';
import { useSocialContext } from '../contexts/SocialContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { CallMode, PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';

interface ProfilePeekDrawerProps {
  profile: PublicProfile | null;
  onClose: () => void;
  onStartDirectChat: (uid: string, displayName: string, prompt?: string) => void;
  onStartDirectCall?: (uid: string, displayName: string, mode: CallMode) => void;
  onSendFlowerXp?: (displayName: string) => void;
}

type ProfileTab = 'about' | 'posts' | 'creations' | 'friends';

const EXTRA_FLOWERS_KEY = 'chatfxp-profile-flowers-v1';

function loadFlowersMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(EXTRA_FLOWERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function ProfilePeekDrawer({
  profile,
  onClose,
  onStartDirectChat,
  onStartDirectCall,
  onSendFlowerXp,
}: ProfilePeekDrawerProps) {
  const {
    getFriendState,
    sendFriendRequest,
    acceptFriendRequest,
    unfriend,
    blockUser,
    unblockUser,
    isFollowingUser,
    toggleFollowUser,
  } = useSocialContext();
  const { openDirectChat } = useChatContext();

  const [flowersMap, setFlowersMap] = useState<Record<string, number>>(loadFlowersMap);
  const [flowerFlash, setFlowerFlash] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('about');
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const dragLockRef = useRef<'none' | 'h' | 'v'>('none');

  const sampleFriends = useMemo(() => {
    if (!profile) return [];
    return SYSTEM_SIMULATED_PROFILES_50.filter((p) => p.uid !== profile.uid).slice(0, 6);
  }, [profile]);

  const handleOpenDm = useCallback(
    (prompt?: string) => {
      if (!profile) return;
      openDirectChat({
        uid: profile.uid,
        name: profile.displayName,
        avatarUrl: profile.avatarUrl,
        city: profile.city,
        isOnline: profile.isOnline,
        initialMessage: prompt,
      });
      onStartDirectChat(profile.uid, profile.displayName, prompt);
      onClose();
    },
    [profile, openDirectChat, onStartDirectChat, onClose],
  );

  const handleSendFlower = useCallback(() => {
    if (!profile) return;
    setFlowersMap((prev) => {
      const next = { ...prev, [profile.uid]: (prev[profile.uid] || 0) + 1 };
      try {
        window.localStorage.setItem(EXTRA_FLOWERS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setFlowerFlash(true);
    window.setTimeout(() => setFlowerFlash(false), 900);
    onSendFlowerXp?.(profile.displayName);
  }, [profile, onSendFlowerXp]);

  useEffect(() => {
    if (!profile) return;
    setActiveTab('about');
    setDragX(0);
    const tabs: readonly ProfileTab[] = ['about', 'posts', 'creations', 'friends'];
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '[' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveTab((prev) => tabs[(tabs.indexOf(prev) - 1 + tabs.length) % tabs.length]);
      } else if (e.key === ']' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveTab((prev) => tabs[(tabs.indexOf(prev) + 1) % tabs.length]);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleOpenDm();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleSendFlower();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profile, onClose, handleOpenDm, handleSendFlower]);

  if (!profile) return null;

  const friendState = getFriendState(profile.uid);
  const isFollowing = isFollowingUser(profile.uid);
  const totalFlowers = (profile.flowers || 0) + (flowersMap[profile.uid] || 0);
  const firstName = profile.displayName.split(' ')[0] || profile.displayName;

  const handleDrawerTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartXRef.current = t.clientX;
    touchStartYRef.current = t.clientY;
    dragLockRef.current = 'none';
    setDragging(true);
  };

  const handleDrawerTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - touchStartXRef.current;
    const dy = t.clientY - touchStartYRef.current;
    if (dragLockRef.current === 'none') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      dragLockRef.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
    }
    if (dragLockRef.current !== 'h') return;
    setDragX(Math.max(0, dx));
  };

  const handleDrawerTouchEnd = () => {
    const finalDx = dragX;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    dragLockRef.current = 'none';
    setDragging(false);
    setDragX(0);
    if (finalDx >= 88) {
      onClose();
    }
  };

  const icebreakers = [
    `היי ${firstName}! מה נשמע? 👋`,
    `ראיתי את הפרופיל שלך ב-chatfxp ✨`,
    `יש לך המלצה למקום טוב ב${profile.city || 'אזור'}?`,
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`כרטיס פרופיל של ${profile.displayName}`}
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleDrawerTouchStart}
        onTouchMove={handleDrawerTouchMove}
        onTouchEnd={handleDrawerTouchEnd}
        onTouchCancel={handleDrawerTouchEnd}
        style={{
          transform: dragX > 0 ? `translate3d(${dragX}px, 0, 0)` : undefined,
          transition: dragging ? 'none' : 'transform 180ms ease-out',
        }}
        className="milk-glass-drawer w-full max-w-[420px] h-full border-r flex flex-col overflow-y-auto"
      >
        {/* Cover Banner */}
        <div className="relative h-28 bg-gradient-to-l from-[#0a3f2d] via-[#0f5e43] to-[#c79236] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור כרטיס פרופיל"
            className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-black/35 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${profile.isOnline ? 'bg-emerald-400' : 'bg-slate-400'}`} />
            {profile.isOnline ? 'מחובר/ת עכשיו' : 'נראה/תה לאחרונה'}
          </span>
        </div>

        {/* Profile Identity Header */}
        <div className="px-5 pb-6 -mt-10 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div className="rounded-full p-1 bg-white dark:bg-[#0b1b16] shadow-md">
              <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="lg" />
            </div>
            <div className="flex items-center gap-1.5 pb-1">
              <span className="px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1">
                <Flower2 className="w-3.5 h-3.5" />
                <span className="tabular-nums">{totalFlowers}</span>
              </span>
              {typeof profile.datingAge === 'number' && profile.datingAge > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold tabular-nums">
                  גיל {profile.datingAge}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white leading-tight">
              {profile.displayName}
            </h2>
            <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-mono" dir="ltr">
                @{profile.handle}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                {profile.city || 'ישראל'}
              </span>
              {profile.occupation && (
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-[#c79236]" />
                  {profile.occupation}
                </span>
              )}
            </div>
          </div>

          {/* Primary Actions: DM, Full Friend State Machine, Flower, Voice/Follow */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOpenDm()}
              className="h-10 rounded-xl theme-accent-btn text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              <span>הודעה פרטית</span>
            </button>

            {friendState === 'friends' ? (
              <button
                type="button"
                onClick={() => void unfriend(profile.uid)}
                className="h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
              >
                <UserCheck className="w-4 h-4" />
                <span>חברים ✓</span>
              </button>
            ) : friendState === 'request_sent' ? (
              <button
                type="button"
                onClick={() => void unfriend(profile.uid)}
                className="h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300/70"
              >
                <UserMinus className="w-4 h-4" />
                <span>בקשה נשלחה</span>
              </button>
            ) : friendState === 'request_received' ? (
              <button
                type="button"
                onClick={() => void acceptFriendRequest(profile.uid)}
                className="h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border bg-[#0f5e43] text-white border-[#0f5e43]"
              >
                <Check className="w-4 h-4" />
                <span>אשר בקשת חברות</span>
              </button>
            ) : friendState === 'blocked' ? (
              <button
                type="button"
                onClick={() => unblockUser(profile.uid)}
                className="h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300/70"
              >
                <Ban className="w-4 h-4" />
                <span>בטל חסימה</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void sendFriendRequest(profile.uid, profile.topics?.[0] || 'forum')}
                className="h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors border bg-[#f4f6f2] dark:bg-[#132922] text-slate-800 dark:text-slate-100 border-transparent hover:border-[#0f5e43]/40"
              >
                <UserPlus className="w-4 h-4" />
                <span>הוסף לחברים</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSendFlower}
              className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all border ${
                flowerFlash
                  ? 'bg-rose-600 text-white border-rose-600 scale-[1.03]'
                  : 'bg-rose-50/90 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-950/60'
              }`}
            >
              <Flower2 className="w-4 h-4" />
              <span>{flowerFlash ? 'נשלח פרח! 🌸' : 'שלח פרח (+5 XP)'}</span>
            </button>

            {onStartDirectCall ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartDirectCall(profile.uid, profile.displayName, 'audio');
                }}
                className="h-10 rounded-xl bg-[#f4f6f2] dark:bg-[#132922] hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Phone className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>שיחת קול</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleFollowUser(profile.uid)}
                className="h-10 rounded-xl bg-[#f4f6f2] dark:bg-[#132922] text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                <span>{isFollowing ? 'עוקב/ת ✓' : 'עקוב'}</span>
              </button>
            )}
          </div>

          {/* Facebook-Style Profile Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
            {(
              [
                { id: 'about', label: 'אודות' },
                { id: 'posts', label: 'פוסטים' },
                { id: 'creations', label: 'הבמה האישית' },
                { id: 'friends', label: 'חברים' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 h-8 rounded-lg text-[11px] font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-[#143027] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'about' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/75 dark:bg-[#122620]/80 border border-black/5 dark:border-white/10 p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">על עצמי</div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {profile.bio || 'פעיל/ה בקהילת chatfxp — אוהב/ת שיחות טובות, מוזיקה ומפגשים חדשים.'}
                </p>
                {(profile.datingIntent || profile.datingLookingFor) && (
                  <div className="pt-1.5 border-t border-black/5 dark:border-white/10 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                    <Heart className="w-3.5 h-3.5 shrink-0" />
                    <span>{profile.datingIntent || profile.datingLookingFor}</span>
                  </div>
                )}
              </div>

              {profile.topics && profile.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 text-[11px] font-semibold border border-emerald-200/60 dark:border-emerald-800/50"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  שבור את הקרח בלחיצה אחת
                </div>
                {icebreakers.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleOpenDm(prompt)}
                    className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-[#122620] hover:bg-emerald-50 dark:hover:bg-[#173329] border border-black/5 dark:border-white/10 text-right text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'posts' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-white/75 dark:bg-[#122620]/80 border border-black/5 dark:border-white/10 p-3.5 text-xs space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  {profile.postsCount || 12} פוסטים פעילים בקהילה
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  שלח הודעה פרטית כדי לדבר עם {firstName} על הדיונים האחרונים ב{profile.city || 'אזור'}.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'creations' && (
            <div className="rounded-2xl bg-white/75 dark:bg-[#122620]/80 border border-black/5 dark:border-white/10 p-3.5 text-xs space-y-2">
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#c79236]" />
                <span>הבמה האישית של {firstName}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                יצירות, שירים, סיפורים ותוכן אישי שפורסמו על ידי {profile.displayName} יופיעו כאן.
              </p>
            </div>
          )}

          {activeTab === 'friends' && (
            <div className="grid grid-cols-2 gap-2">
              {sampleFriends.map((f) => (
                <div
                  key={f.uid}
                  className="rounded-xl bg-white/75 dark:bg-[#122620]/80 border border-black/5 dark:border-white/10 p-2.5 flex items-center gap-2"
                >
                  <UserAvatar src={f.avatarUrl} name={f.displayName} size="xs" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {f.displayName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                      <Users className="w-2.5 h-2.5" />
                      {f.city}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Subtle Safety Action */}
          {friendState !== 'blocked' && (
            <button
              type="button"
              onClick={() => blockUser(profile.uid)}
              className="text-[11px] text-slate-500 hover:text-rose-600 inline-flex items-center gap-1 pt-2"
            >
              <Ban className="w-3 h-3" />
              <span>חסום משתמש זה</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
