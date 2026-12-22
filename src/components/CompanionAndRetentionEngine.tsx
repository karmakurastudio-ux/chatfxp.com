import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Flame,
  Gamepad2,
  Globe,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';

export interface CompanionProfileState {
  xp: number;
  streakDays: number;
  lastVisitDate: string;
  nickname: string;
  flairEmoji: string;
  moodHe: string;
  unlockedBadges: string[];
}

const STORAGE_KEY = 'chatfxp_companion_state_v1';

const LEVEL_TIERS = [
  { minXp: 0, titleHe: 'סייר חדש', badgeHe: '🌱' },
  { minXp: 80, titleHe: 'חוקר הקהילה', badgeHe: '🧭' },
  { minXp: 200, titleHe: 'רוח חופשית', badgeHe: '✨' },
  { minXp: 380, titleHe: 'כוכב הלילה', badgeHe: '🌟' },
  { minXp: 650, titleHe: 'שגריר ישראל והעולם', badgeHe: '🌍' },
  { minXp: 1000, titleHe: 'אגדת הפורטל', badgeHe: '👑' },
];

const FLAIR_CHOICES = ['🌴', '⚡', '🎵', '🚀', '🔥', '🦊', '☕', '🌟', '🎸', '🌊'];

const MOOD_PRESETS = [
  'פתוח לשיחה וקפה טוב',
  'באווירת תאילנד ושמש',
  'מחפש מסיבה להערב',
  'חוקר חדשות וטרנדים',
  'שובר שיאים במשחקים',
  'במצב השראה וכתיבה',
];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadCompanionState(fallbackName = ''): CompanionProfileState {
  const today = todayKey();
  const base: CompanionProfileState = {
    xp: 35,
    streakDays: 1,
    lastVisitDate: today,
    nickname: fallbackName,
    flairEmoji: '🌴',
    moodHe: MOOD_PRESETS[0],
    unlockedBadges: ['חבר מייסד'],
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = { ...base, ...JSON.parse(raw) } as CompanionProfileState;
    if (parsed.lastVisitDate !== today) {
      const prev = new Date(`${parsed.lastVisitDate}T00:00:00Z`).getTime();
      const now = new Date(`${today}T00:00:00Z`).getTime();
      const diffDays = Math.round((now - prev) / 86_400_000);
      parsed.streakDays = diffDays === 1 ? parsed.streakDays + 1 : 1;
      parsed.xp += 15;
      parsed.lastVisitDate = today;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return base;
  }
}

export function saveCompanionState(state: CompanionProfileState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota
  }
}

export function getLevelInfo(xp: number) {
  let current = LEVEL_TIERS[0];
  let next = LEVEL_TIERS[1];
  for (let i = 0; i < LEVEL_TIERS.length; i += 1) {
    if (xp >= LEVEL_TIERS[i].minXp) {
      current = LEVEL_TIERS[i];
      next = LEVEL_TIERS[i + 1] || LEVEL_TIERS[i];
    }
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = next === current ? 100 : Math.min(100, Math.round(((xp - current.minXp) / span) * 100));
  return { current, next, progressPct };
}

interface CompanionAndRetentionEngineProps {
  state: CompanionProfileState;
  onUpdateState: (patch: Partial<CompanionProfileState>) => void;
  companionNudgeHe?: string;
  toastMessage?: { id: number; textHe: string; xpGain?: number } | null;
  onDismissToast: () => void;
  onJumpToGames: () => void;
  onJumpToLiveBroker: () => void;
}

export function CompanionAndRetentionEngine({
  state,
  onUpdateState,
  companionNudgeHe,
  toastMessage,
  onDismissToast,
  onJumpToGames,
  onJumpToLiveBroker,
}: CompanionAndRetentionEngineProps) {
  const [open, setOpen] = useState(false);
  const [draftNick, setDraftNick] = useState(state.nickname);
  const [savedPing, setSavedPing] = useState(false);

  useEffect(() => {
    setDraftNick(state.nickname);
  }, [state.nickname]);

  const levelInfo = useMemo(() => getLevelInfo(state.xp), [state.xp]);

  const handleSaveNickname = () => {
    onUpdateState({ nickname: draftNick.trim().slice(0, 28) });
    setSavedPing(true);
    window.setTimeout(() => setSavedPing(false), 1400);
  };

  return (
    <>
      {/* Gentle Dopamine / Companion Toast Nudge */}
      {toastMessage && (
        <div
          dir="rtl"
          className="fixed bottom-[94px] md:bottom-[56px] right-4 z-40 max-w-xs rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 backdrop-blur-md border border-[#c79236]/45 shadow-2xl px-3.5 py-2.5 flex items-center gap-2.5"
        >
          <span className="text-lg shrink-0">{state.flairEmoji}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
              {toastMessage.textHe}
            </div>
            {toastMessage.xpGain && toastMessage.xpGain > 0 && (
              <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400">
                +{toastMessage.xpGain} נקודות ניסיון!
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="סגור הודעה"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Floating Companion Orb */}
      <div className="fixed left-16 bottom-[92px] md:bottom-[54px] z-30">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title="המלווה האישי שלך · רצף יומי, כינוי ואתגרים"
          className="h-9 px-3 rounded-full bg-white/95 dark:bg-[#0d1e19]/95 border border-[#c79236]/55 shadow-lg hover:scale-105 active:scale-95 transition-transform inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white"
        >
          <span>{state.flairEmoji}</span>
          <span className="hidden sm:inline max-w-[90px] truncate">
            {state.nickname || levelInfo.current.titleHe}
          </span>
          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-mono">
            <Flame className="w-3.5 h-3.5" />
            {state.streakDays}
          </span>
        </button>

        {open && (
          <div
            dir="rtl"
            className="absolute left-0 bottom-12 w-80 sm:w-[340px] rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-gradient-to-l from-[#0f5e43] to-[#1a4734] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{state.flairEmoji}</span>
                <div>
                  <div className="text-sm font-extrabold">
                    {state.nickname || 'הפרופיל החי שלך'}
                  </div>
                  <div className="text-[11px] text-amber-300 font-bold">
                    {levelInfo.current.badgeHe} {levelInfo.current.titleHe} · רצף {state.streakDays} ימים
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגור"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              {/* XP Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-[#c79236]" />
                    <span>{state.xp} נקודות</span>
                  </span>
                  <span className="text-[#0f5e43] dark:text-emerald-400">
                    השלב הבא: {levelInfo.next.titleHe}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-[#132922] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#0f5e43] to-[#c79236] transition-all duration-500"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
              </div>

              {/* Companion Live Greeting / Nudge */}
              {companionNudgeHe && (
                <div className="rounded-2xl bg-[#f6f4ee] dark:bg-[#132922] p-3 text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#c79236] shrink-0 mt-0.5" />
                  <span>{companionNudgeHe}</span>
                </div>
              )}

              {/* Quick Fun Nickname, Flair & Mood Customizer */}
              <div className="space-y-2.5 pt-1 border-t border-slate-100 dark:border-[#1c352c]">
                <div className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                  <span>הכינוי והאייקון האישי שלך</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftNick}
                    onChange={(e) => setDraftNick(e.target.value)}
                    placeholder="בחר כינוי מגניב..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-[#0f5e43]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNickname}
                    className="px-3 py-1.5 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white font-bold inline-flex items-center gap-1"
                  >
                    {savedPing ? <Check className="w-3.5 h-3.5" /> : <span>שמור</span>}
                  </button>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {FLAIR_CHOICES.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => onUpdateState({ flairEmoji: em })}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm transition-transform ${
                        state.flairEmoji === em
                          ? 'bg-amber-100 dark:bg-amber-950/60 ring-2 ring-[#c79236] scale-110'
                          : 'bg-slate-100 dark:bg-[#132922] hover:scale-105'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1">
                  {MOOD_PRESETS.slice(0, 4).map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => onUpdateState({ moodHe: mood })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        state.moodHe === mood
                          ? 'bg-[#0f5e43] text-white'
                          : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Daily Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-[#1c352c]">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onJumpToGames();
                  }}
                  className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-200 font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>שחק וצבור XP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onJumpToLiveBroker();
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>מבזקים מהעולם</span>
                </button>
              </div>

              {state.unlockedBadges.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  <Award className="w-3.5 h-3.5 text-[#c79236]" />
                  {state.unlockedBadges.slice(0, 4).map((b) => (
                    <span
                      key={b}
                      className="px-2 py-0.5 rounded-md bg-[#f6f4ee] dark:bg-[#132922] font-bold text-slate-700 dark:text-slate-200"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
