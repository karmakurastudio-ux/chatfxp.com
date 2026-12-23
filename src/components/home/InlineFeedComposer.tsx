import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  BarChart3,
  Image as ImageIcon,
  Lock,
  LogIn,
  Music2,
  Plus,
  Send,
  Smile,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { PublicProfile, SubsiteId } from '../../types/portal';
import type { TraditionLevel } from '../../types/portalSuite';
import { UserAvatar } from '../PortalLogo';

export type InlineComposerMode = 'post' | 'poll' | 'anonymous';
export type AnonymousMood = 'confession' | 'dilemma' | 'advice' | 'secret_praise';

export interface InlineFeedPublishPayload {
  mode: InlineComposerMode;
  subsite: SubsiteId;
  category: string;
  title: string;
  body: string;
  city: string;
  isAnonymous: boolean;
  pollOptions: string[];
  anonymousMood?: AnonymousMood;
}

interface InlineFeedComposerProps {
  profile: PublicProfile | null;
  isSignedIn: boolean;
  detectedCity: string;
  traditionLevel?: TraditionLevel;
  shabbatQuietMode?: boolean;
  onPublishInline: (payload: InlineFeedPublishPayload) => Promise<boolean>;
  onRequireLogin: (reasonHe?: string) => void;
  onOpenFullComposer: (mode?: 'photo' | 'video' | 'meme' | 'music' | 'question') => void;
}

const TARGET_HUBS: ReadonlyArray<{ id: SubsiteId; labelHe: string; categoryHe: string }> = [
  { id: 'forum', labelHe: 'פיד פתוח ודיונים', categoryHe: 'דיון קהילתי' },
  { id: 'news', labelHe: 'חדשות ומבזקים', categoryHe: 'אקטואליה' },
  { id: 'stage', labelHe: 'במה ויצירה', categoryHe: 'שירה וטור אישי' },
  { id: 'nightlife', labelHe: 'בילויים והמלצות', categoryHe: 'המלצה חמה' },
  { id: 'dating', labelHe: 'היכרויות וחברים', categoryHe: 'היכרות ושיחה' },
];

const ANON_MOODS: ReadonlyArray<{ id: AnonymousMood; labelHe: string }> = [
  { id: 'dilemma', labelHe: 'דילמה' },
  { id: 'advice', labelHe: 'התייעצות' },
  { id: 'confession', labelHe: 'וידוי מהלב' },
  { id: 'secret_praise', labelHe: 'פרגון סודי' },
];

export function InlineFeedComposer({
  profile,
  isSignedIn,
  detectedCity,
  traditionLevel = 'secular',
  shabbatQuietMode = false,
  onPublishInline,
  onRequireLogin,
  onOpenFullComposer,
}: InlineFeedComposerProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<InlineComposerMode>('post');
  const [text, setText] = useState('');
  const [targetHubId, setTargetHubId] = useState<SubsiteId>('forum');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [anonMood, setAnonMood] = useState<AnonymousMood>('dilemma');
  const [submitting, setSubmitting] = useState(false);

  const isObservant = traditionLevel === 'observant';

  const openMode = (nextMode: InlineComposerMode) => {
    setMode(nextMode);
    setExpanded(true);
  };

  const validPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const canSubmit =
    !submitting &&
    !shabbatQuietMode &&
    text.trim().length >= 3 &&
    (mode !== 'poll' || validPollOptions.length >= 2);

  const handleUpdatePollOption = (idx: number, val: string) => {
    setPollOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleAddPollOption = () => {
    if (pollOptions.length >= 4) return;
    setPollOptions((prev) => [...prev, '']);
  };

  const handleRemovePollOption = (idx: number) => {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitForm = async () => {
    if (shabbatQuietMode) return;
    const raw = text.trim();
    if (raw.length < 3) return;
    if (mode === 'poll' && validPollOptions.length < 2) return;

    if (!isSignedIn) {
      onRequireLogin('התחברו בשנייה כדי לפרסם בפיד הקהילה (הטיוטה שכתבתם נשמרת)');
      return;
    }

    const lines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const derivedTitle =
      lines[0].length > 110 ? `${lines[0].slice(0, 107)}...` : lines[0];
    const derivedBody =
      lines.length > 1
        ? lines.slice(1).join('\n')
        : mode === 'poll'
          ? 'הצביעו בסקר וכתבו בתגובות למה בחרתם דווקא באפשרות הזו.'
          : mode === 'anonymous'
            ? isObservant
              ? 'שאלה אנונימית לקהילה ולרבנים — אשמח למענה מכבד.'
              : 'אשמח לשמוע את הדעה הכנה שלכם בתגובות.'
            : raw;

    const hubObj = TARGET_HUBS.find((h) => h.id === targetHubId) || TARGET_HUBS[0];
    const resolvedSubsite: SubsiteId = mode === 'anonymous' ? 'ask' : hubObj.id;
    const resolvedCategory =
      mode === 'poll'
        ? 'סקר קהילה'
        : mode === 'anonymous'
          ? anonMood === 'confession'
            ? 'וידויים וסודות'
            : anonMood === 'advice'
              ? 'התייעצות כללית'
              : anonMood === 'secret_praise'
                ? 'פרגון ואהבה'
                : 'דילמות אישיות'
          : hubObj.categoryHe;

    const finalTitle =
      mode === 'anonymous' && isObservant && !derivedTitle.startsWith('[שאלה לרב]')
        ? `[שאלה לרב] ${derivedTitle}`
        : derivedTitle;

    setSubmitting(true);
    try {
      const ok = await onPublishInline({
        mode,
        subsite: resolvedSubsite,
        category: resolvedCategory,
        title: finalTitle,
        body: derivedBody,
        city: detectedCity || 'תל אביב-יפו',
        isAnonymous: mode === 'anonymous',
        pollOptions: mode === 'poll' ? validPollOptions.slice(0, 4) : [],
        anonymousMood: mode === 'anonymous' ? anonMood : undefined,
      });
      if (ok) {
        setText('');
        setPollOptions(['', '']);
        setMode('post');
        setExpanded(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitForm();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
      e.preventDefault();
      void submitForm();
    }
  };

  return (
    <form
      dir="rtl"
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xs px-3 py-2.5 space-y-2.5 transition-colors"
    >
      {/* Top 1-Row Anchor (Clean Collapsed Trigger or Active Mode Header) */}
      <div className="flex items-start gap-2.5">
        <div className="shrink-0 pt-0.5">
          {mode === 'anonymous' && expanded ? (
            <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-emerald-950 text-emerald-300 flex items-center justify-center border border-emerald-500/30">
              <Lock className="w-4 h-4" />
            </div>
          ) : (
            <UserAvatar
              src={profile?.avatarUrl || ''}
              name={profile?.displayName || 'אורח'}
              size="sm"
            />
          )}
        </div>

        {!expanded ? (
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => openMode('post')}
              className="flex-1 min-w-0 h-9 px-3.5 rounded-full bg-[#f2f4ef] dark:bg-[#132922] hover:bg-[#e8ede6] dark:hover:bg-[#18332a] text-right text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 truncate transition-colors"
            >
              {profile?.displayName
                ? `שתף/י מחשבה, שאלה או סקר מהיר, ${profile.displayName}...`
                : 'שתפו מחשבה, שאלה או סקר מהיר עם הקהילה...'}
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => openMode('poll')}
                title="צור סקר מהיר"
                className="h-9 px-2.5 rounded-xl bg-[#f4f7f2] dark:bg-[#132922] hover:bg-[#e5ede3] dark:hover:bg-[#1a372e] text-[#0f5e43] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">סקר</span>
              </button>
              <button
                type="button"
                onClick={() => openMode('anonymous')}
                title={isObservant ? 'שאלה אנונימית לרב' : 'שאלה או וידוי אנונימי'}
                className="h-9 px-2.5 rounded-xl bg-[#f4f7f2] dark:bg-[#132922] hover:bg-[#e5ede3] dark:hover:bg-[#1a372e] text-indigo-700 dark:text-indigo-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isObservant ? 'לרב' : 'אנונימי'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  isSignedIn
                    ? onOpenFullComposer('photo')
                    : onRequireLogin('התחברו כדי להעלות תמונה או וידאו לפיד')
                }
                title="העלה תמונה / מדיה"
                aria-label="העלה תמונה או מדיה"
                className="w-9 h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-w-0 space-y-2">
            {/* Mode Switcher Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#f2f4ef] dark:bg-[#122720]">
                <button
                  type="button"
                  onClick={() => setMode('post')}
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    mode === 'post'
                      ? 'bg-white dark:bg-[#0d1e19] text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  פוסט מהיר
                </button>
                <button
                  type="button"
                  onClick={() => setMode('poll')}
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    mode === 'poll'
                      ? 'bg-white dark:bg-[#0d1e19] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>סקר חי</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('anonymous')}
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    mode === 'anonymous'
                      ? 'bg-white dark:bg-[#0d1e19] text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isObservant ? 'שאלה לרב (אנונימי)' : 'אנונימי'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="כווץ עורך מהיר"
                className="w-7 h-7 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[#132922] text-slate-500 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Main Inline Textarea */}
            <textarea
              autoFocus
              rows={mode === 'poll' ? 2 : 3}
              maxLength={1200}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                mode === 'poll'
                  ? 'מה שאלת הסקר שלך? (למשל: לאן הכי שווה לצאת בחמישי בערב?)'
                  : mode === 'anonymous'
                    ? isObservant
                      ? 'כתבו שאלה לרב או התייעצות אנונימית — שמכם לא יופיע בשום מקום...'
                      : 'שתפו דילמה, וידוי או שאלה ב-100% אנונימיות...'
                    : 'כתבו פוסט קצר, חדשה מקומית או נושא לדיון... (שורה ראשונה תהפוך לכותרת)'
              }
              className="w-full rounded-xl bg-[#f6f8f4] dark:bg-[#11261f] border border-[#dce3d6] dark:border-[#1c352c] px-3 py-2 text-xs sm:text-[13px] text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#0f5e43] dark:focus:border-emerald-400 resize-none leading-relaxed"
            />

            {/* Inline Poll Options Builder */}
            {mode === 'poll' && (
              <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#0a1914] border border-[#e2e7dd] dark:border-[#1c352c] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span>אפשרויות הצבעה (2–4)</span>
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddPollOption}
                      className="text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      <span>הוסף אפשרות</span>
                    </button>
                  )}
                </div>
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={70}
                      value={opt}
                      onChange={(e) => handleUpdatePollOption(idx, e.target.value)}
                      placeholder={`אפשרות ${idx + 1}...`}
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white dark:bg-[#10241d] border border-[#dce3d6] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePollOption(idx)}
                        aria-label={`הסר אפשרות ${idx + 1}`}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Anonymous Mood Selector */}
            {mode === 'anonymous' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
                  סגנון:
                </span>
                {ANON_MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAnonMood(m.id)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                      anonMood === m.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[#f2f4ef] dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                    }`}
                  >
                    {m.labelHe}
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Controls Row: Hub Picker + Full Media Tools + Submit */}
            <div className="pt-1.5 border-t border-[#ecefe8] dark:border-[#193028] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {mode !== 'anonymous' && (
                  <select
                    aria-label="בחר מתחם לפרסום"
                    value={targetHubId}
                    onChange={(e) => setTargetHubId(e.target.value as SubsiteId)}
                    className="h-8 px-2.5 rounded-lg bg-[#f2f4ef] dark:bg-[#132922] border border-[#dce3d6] dark:border-[#1c352c] text-[11px] font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    {TARGET_HUBS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.labelHe}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() =>
                    isSignedIn
                      ? onOpenFullComposer('photo')
                      : onRequireLogin('התחברו כדי להוסיף תמונה, וידאו או מם')
                  }
                  className="h-8 px-2 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[#132922] text-[11px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1"
                  title="הוסף תמונה או וידאו בעורך המלא"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                  <Video className="w-3.5 h-3.5 text-rose-500" />
                  <Smile className="w-3.5 h-3.5 text-amber-500 hidden sm:inline" />
                  <Music2 className="w-3.5 h-3.5 text-[#c79236] hidden sm:inline" />
                  <span className="hidden md:inline">מדיה / עורך מלא</span>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {shabbatQuietMode && (
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    מצב שבת שקט פעיל
                  </span>
                )}
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="h-8.5 px-4 rounded-xl theme-accent-btn disabled:opacity-45 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity"
                >
                  {!isSignedIn ? (
                    <>
                      <LogIn className="w-3.5 h-3.5" />
                      <span>התחבר לפרסום</span>
                    </>
                  ) : submitting ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 animate-spin" />
                      <span>מפרסם...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {mode === 'poll'
                          ? 'פרסם סקר'
                          : mode === 'anonymous'
                            ? 'פרסם אנונימי'
                            : 'פרסם עכשיו'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
