import { useEffect, useState } from 'react';
import {
  Briefcase,
  Flower2,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { CallMode, PublicProfile } from '../types/portal';
import { emitSocialStorageUpdate } from '../utils/profileLookup';
import { UserAvatar } from './PortalLogo';

interface ProfilePeekDrawerProps {
  profile: PublicProfile | null;
  onClose: () => void;
  onStartDirectChat: (uid: string, displayName: string, prompt?: string) => void;
  onStartDirectCall?: (uid: string, displayName: string, mode: CallMode) => void;
  onSendFlowerXp?: (displayName: string) => void;
}

const FRIENDS_STORAGE_KEY = 'chatfxp-friends-v1';
const EXTRA_FLOWERS_KEY = 'chatfxp-profile-flowers-v1';

function loadFriendSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FRIENDS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(
      Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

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
  const [friendUids, setFriendUids] = useState<Set<string>>(loadFriendSet);
  const [flowersMap, setFlowersMap] = useState<Record<string, number>>(loadFlowersMap);
  const [flowerFlash, setFlowerFlash] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFriendUids(loadFriendSet());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profile, onClose]);

  if (!profile) return null;

  const isFriend = friendUids.has(profile.uid);
  const totalFlowers = (profile.flowers || 0) + (flowersMap[profile.uid] || 0);
  const firstName = profile.displayName.split(' ')[0] || profile.displayName;

  const toggleFriend = () => {
    setFriendUids((prev) => {
      const next = new Set(prev);
      if (next.has(profile.uid)) next.delete(profile.uid);
      else next.add(profile.uid);
      try {
        window.localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(Array.from(next)));
        emitSocialStorageUpdate();
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const handleSendFlower = () => {
    setFlowersMap((prev) => {
      const next = { ...prev, [profile.uid]: (prev[profile.uid] || 0) + 1 };
      try {
        window.localStorage.setItem(EXTRA_FLOWERS_KEY, JSON.stringify(next));
        emitSocialStorageUpdate();
      } catch {
        /* ignore */
      }
      return next;
    });
    setFlowerFlash(true);
    window.setTimeout(() => setFlowerFlash(false), 900);
    onSendFlowerXp?.(profile.displayName);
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
        className="w-full max-w-[390px] h-full bg-white dark:bg-[#0b1b16] border-r border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl flex flex-col overflow-y-auto"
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
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            מחובר/ת עכשיו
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
              {profile.datingAge > 0 && (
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
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-1">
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

          {/* Primary Actions: DM, Friend, Flower, Voice Call */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartDirectChat(profile.uid, profile.displayName);
              }}
              className="h-10 rounded-xl theme-accent-btn text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              <span>הודעה פרטית</span>
            </button>

            <button
              type="button"
              onClick={toggleFriend}
              className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors border ${
                isFriend
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-[#f4f6f2] dark:bg-[#132922] text-slate-800 dark:text-slate-100 border-transparent hover:border-[#0f5e43]/40'
              }`}
            >
              {isFriend ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>חברים ✓</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>הוסף לחברים</span>
                </>
              )}
            </button>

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
              <div className="h-10 rounded-xl bg-[#f4f6f2] dark:bg-[#132922] text-slate-600 dark:text-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                <span>{profile.postsCount || 12} פוסטים</span>
              </div>
            )}
          </div>

          {/* Bio & Dating Intent */}
          <div className="rounded-2xl bg-[#f6f8f4] dark:bg-[#122620] border border-[#e5ebe0] dark:border-[#1f3b31] p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">על עצמי</div>
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {profile.bio || 'פעיל/ה בקהילת chatfxp — אוהב/ת שיחות טובות, מוזיקה ומפגשים חדשים.'}
            </p>
            {(profile.datingIntent || profile.datingLookingFor) && (
              <div className="pt-1.5 border-t border-[#e5ebe0] dark:border-[#1f3b31] flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                <Heart className="w-3.5 h-3.5 shrink-0" />
                <span>{profile.datingIntent || profile.datingLookingFor}</span>
              </div>
            )}
          </div>

          {/* Interests / Topics */}
          {profile.topics && profile.topics.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                תחומי עניין
              </div>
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
            </div>
          )}

          {/* One-Tap Hebrew Icebreakers */}
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              שבור את הקרח בלחיצה אחת
            </div>
            <div className="space-y-1.5">
              {icebreakers.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartDirectChat(profile.uid, profile.displayName, prompt);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#122620] hover:bg-emerald-50 dark:hover:bg-[#173329] border border-[#e2e5dc] dark:border-[#1f3b31] text-right text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
