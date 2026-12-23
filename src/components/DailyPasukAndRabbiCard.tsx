import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Copy,
  Flame,
  Loader2,
  Mic,
  MicOff,
  Music,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { DailyPasuk, TraditionLevel, UserProfileTraditionSettings } from '../types/portalSuite';
import {
  askAiRabbi,
  fetchDailyPasuk,
  setRabbiAmbientSound,
  speakDeepHebrewVoice,
  stopDeepHebrewVoice,
  TRADITION_LEVEL_META,
  transcribeHebrewAudio,
  type AiRabbiAnswer,
} from '../services/traditionModeService';

interface DailyPasukAndRabbiCardProps {
  compact?: boolean;
  onOpenSiddur?: () => void;
  onNotify?: (msg: string) => void;
}

export const DailyPasukAndRabbiCard: React.FC<DailyPasukAndRabbiCardProps> = ({
  compact = false,
  onOpenSiddur,
  onNotify,
}) => {
  const [pasuk, setPasuk] = useState<DailyPasuk | null>(null);
  const [copied, setCopied] = useState(false);
  const [rabbiOpen, setRabbiOpen] = useState(!compact);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<AiRabbiAnswer | null>(null);
  const [speakingTarget, setSpeakingTarget] = useState<null | 'pasuk' | 'answer'>(null);
  const [ambientOn, setAmbientOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    let active = true;
    void fetchDailyPasuk().then((data) => {
      if (active) setPasuk(data);
    });
    return () => {
      active = false;
      stopDeepHebrewVoice();
      setRabbiAmbientSound(false);
    };
  }, []);

  const handleCopyPasuk = async () => {
    if (!pasuk) return;
    const shareText = `${pasuk.verseNikudHe} (${pasuk.citationHe})\n${pasuk.reflectionHe}\n${window.location.origin}/#daily-pasuk`;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // Fallback ignored if clipboard restricted
    }
    setCopied(true);
    onNotify?.('הקישור הועתק');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = (target: 'pasuk' | 'answer', text: string) => {
    if (speakingTarget === target) {
      stopDeepHebrewVoice();
      setSpeakingTarget(null);
      return;
    }
    const ok = speakDeepHebrewVoice(text, {
      onStart: () => setSpeakingTarget(target),
      onEnd: () => setSpeakingTarget(null),
    });
    if (!ok) {
      onNotify?.('הדפדפן אינו תומך בהקראה קולית בעברית');
    }
  };

  const handleToggleAmbient = () => {
    const next = !ambientOn;
    setAmbientOn(next);
    setRabbiAmbientSound(next);
    onNotify?.(next ? 'אווירת ניגון רקע שקטה הופעלה' : 'אווירת רקע כובתה');
  };

  const handleAskRabbi = async (e?: React.FormEvent, overrideQuestion?: string) => {
    if (e) e.preventDefault();
    const q = (overrideQuestion ?? question).trim();
    if (q.length < 3 || asking) return;
    setAsking(true);
    setRabbiOpen(true);
    try {
      const res = await askAiRabbi(q);
      setAnswer(res);
    } finally {
      setAsking(false);
    }
  };

  const handleToggleVoiceRecord = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      // Fallback demo transcription directly if browser lacks MediaRecorder
      setTranscribing(true);
      try {
        const res = await transcribeHebrewAudio(new Blob([], { type: 'audio/webm' }));
        setQuestion(res.textHe);
        onNotify?.('תמלול קולי בעברית הוזן לשאלה');
      } finally {
        setTranscribing(false);
      }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setTranscribing(true);
        try {
          const res = await transcribeHebrewAudio(blob);
          setQuestion(res.textHe);
          onNotify?.(
            res.source === 'cloudflare_whisper'
              ? 'השאלה הקולית תומללה בהצלחה'
              : 'תמלול קולי מוכן — ניתן לערוך ולשלוח',
          );
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      setRecording(true);
      onNotify?.('מקליט שאלה בעברית... לחצו שוב לסיום ותמלול');
    } catch {
      onNotify?.('לא ניתנה הרשאת מיקרופון — ניתן להקליד את השאלה');
    }
  };

  return (
    <section
      dir="rtl"
      className="rounded-2xl bg-gradient-to-l from-[#102520]/95 via-[#0f1f2b]/95 to-[#1c1a33]/95 text-white border border-amber-300/25 p-4 shadow-sm backdrop-blur-xl space-y-3"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-amber-100 flex items-center gap-1.5">
              <span>פסוק יומי והתייעצות עם הרב החכם</span>
            </h3>
            <p className="text-[10.5px] text-slate-300 truncate">
              השראה יומית מנוקדת · קול עברי עמוק · שאלה בטקסט או בהקלטה
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {pasuk && (
            <>
              <button
                type="button"
                onClick={() =>
                  handleSpeak('pasuk', `${pasuk.verseNikudHe}. ${pasuk.citationHe}. ${pasuk.reflectionHe}`)
                }
                aria-label="האזנה לפסוק היומי בקול עמוק"
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  speakingTarget === 'pasuk'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 hover:bg-white/20 text-amber-100'
                }`}
              >
                {speakingTarget === 'pasuk' ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{speakingTarget === 'pasuk' ? 'עצור' : 'האזן'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyPasuk()}
                className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                title="העתק קישור ופסוק"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'הקישור הועתק' : 'העתק'}</span>
              </button>
            </>
          )}

          {onOpenSiddur && (
            <button
              type="button"
              onClick={onOpenSiddur}
              className="h-7 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold"
            >
              סידור ותהילים
            </button>
          )}
        </div>
      </div>

      {/* Daily Pasuk Vocalized Block */}
      {pasuk && (
        <div className="rounded-xl bg-white/8 border border-white/10 px-3.5 py-3 space-y-1.5">
          <div className="text-base sm:text-lg font-extrabold leading-relaxed text-amber-50 tracking-wide">
            {pasuk.verseNikudHe}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-amber-300">— {pasuk.citationHe}</span>
            <span className="text-slate-300/80 font-mono">{pasuk.dateIso}</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-200/95">{pasuk.reflectionHe}</p>
        </div>
      )}

      {/* Toggle for Compact Mode */}
      {compact && !rabbiOpen && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRabbiOpen(true)}
            className="h-8 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>התייעץ עם הרב החכם (טקסט או קול)</span>
          </button>
          <span className="text-[10.5px] text-slate-300/80">לצורך השראה ולימוד בלבד</span>
        </div>
      )}

      {/* AI Rabbi Q&A Section */}
      {rabbiOpen && (
        <div className="pt-2 border-t border-white/12 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-emerald-200 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>התייעצות עם הרב החכם</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleAmbient}
                aria-pressed={ambientOn}
                className={`h-7 px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                  ambientOn
                    ? 'bg-purple-500/35 text-purple-100 border border-purple-300/40'
                    : 'bg-white/8 hover:bg-white/15 text-slate-300'
                }`}
                title="אווירת רקע שלווה ללימוד"
              >
                <Music className="w-3 h-3" />
                <span>{ambientOn ? 'אווירה פעילה' : 'אווירת רקע'}</span>
              </button>
              {compact && (
                <button
                  type="button"
                  onClick={() => setRabbiOpen(false)}
                  className="text-[11px] text-slate-300 hover:text-white px-1.5"
                >
                  מזער
                </button>
              )}
            </div>
          </div>

          <form onSubmit={(e) => void handleAskRabbi(e)} className="flex items-center gap-1.5">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="שאלו על פרשת השבוע, שלום בית, שבת, מידות או התלבטות אישית..."
              className="flex-1 min-w-0 h-9 rounded-xl bg-white/10 border border-white/20 px-3 text-xs text-white placeholder:text-slate-300/70 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
            <button
              type="button"
              onClick={() => void handleToggleVoiceRecord()}
              disabled={transcribing}
              aria-label={recording ? 'עצור הקלטה ותמלל' : 'הקלט שאלה קולית בעברית'}
              title="שאלה קולית בעברית (Whisper)"
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                recording
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-white/12 hover:bg-white/20 text-amber-200'
              }`}
            >
              {transcribing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : recording ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <button
              type="submit"
              disabled={asking || question.trim().length < 3}
              className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              {asking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>שאל</span>
            </button>
          </form>

          {/* Quick Prompt Chips */}
          <div className="flex flex-wrap gap-1.5">
            {[
              'איך להתכונן לשבת בנחת?',
              'עצה מהמקורות לשלום בית וזוגיות',
              'איך להתמודד עם לחץ בעבודה לפי חז״ל?',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setQuestion(chip);
                  void handleAskRabbi(undefined, chip);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] text-slate-200 transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Answer Display + Deep Voice Player */}
          {answer && (
            <div className="rounded-xl bg-black/25 border border-amber-300/25 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-300">{answer.sourceRefHe}</span>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      'answer',
                      `${answer.answerHe}. צעד מעשי להיום: ${answer.practicalStepHe}`,
                    )
                  }
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                    speakingTarget === 'answer'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-amber-400/20 hover:bg-amber-400/30 text-amber-200'
                  }`}
                >
                  {speakingTarget === 'answer' ? (
                    <Square className="w-3 h-3" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{speakingTarget === 'answer' ? 'עצור הקראה' : 'השמע בקול עמוק'}</span>
                </button>
              </div>
              <p className="text-xs leading-relaxed text-slate-100">{answer.answerHe}</p>
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1.5 text-[11.5px] text-emerald-100">
                <strong>צעד מעשי להיום:</strong> {answer.practicalStepHe}
              </div>
            </div>
          )}

          {/* Tasteful Halachic Disclaimer */}
          <p className="text-[10.5px] text-slate-300/80 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
            <span>
              המענה נועד ללימוד, השראה וחיזוק כללי בלבד ואינו מהווה פסק הלכה מחייב. בשאלה הלכתית מעשית יש לפנות לרב מוסמך.
            </span>
          </p>
        </div>
      )}
    </section>
  );
};

/* ── CALM SHABBAT / HOLIDAY QUIET MODE BANNER ── */
interface ShabbatQuietBannerProps {
  shabbatQuietMode: boolean;
  onToggleQuietMode: () => void;
  cityName: string;
}

export const ShabbatQuietBanner: React.FC<ShabbatQuietBannerProps> = ({
  shabbatQuietMode,
  onToggleQuietMode,
  cityName,
}) => {
  return (
    <div
      dir="rtl"
      className={`rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
        shabbatQuietMode
          ? 'bg-gradient-to-l from-amber-50/95 via-amber-100/75 to-white/95 dark:from-amber-950/55 dark:via-[#17211d]/95 dark:to-[#0d1c17]/95 border-amber-300 dark:border-amber-600/50'
          : 'bg-white/85 dark:bg-[#0d201a]/85 border-[#dce3d7] dark:border-[#1c362d]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
          <Flame className="w-4 h-4 text-amber-600 dark:text-amber-300" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
            {shabbatQuietMode ? 'שבת שלום · מצב שקט (קריאה בלבד) פעיל' : `הכנה לשבת ומועדים · ${cityName}`}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-300">
            {shabbatQuietMode
              ? 'פרסום פוסטים והתראות מושהים זמנית לשמירה על אווירת מנוחה ושלווה.'
              : 'ניתן להפעיל מצב שבת שקט (השהיית פרסום והתראות) לפני הדלקת נרות.'}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleQuietMode}
        aria-pressed={shabbatQuietMode}
        className={`h-8 px-3 rounded-xl text-xs font-extrabold transition-colors shrink-0 ${
          shabbatQuietMode
            ? 'bg-amber-600 hover:bg-amber-700 text-white'
            : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 border border-amber-400/35'
        }`}
      >
        {shabbatQuietMode ? 'בטל מצב שקט' : 'הפעל מצב שבת שקט'}
      </button>
    </div>
  );
};

/* ── REUSABLE 3-TIER TRADITION & COMMUNITY EXPERIENCE SELECTOR ── */
interface TraditionLevelSelectorProps {
  settings: UserProfileTraditionSettings;
  onChange: (next: UserProfileTraditionSettings) => void;
  compact?: boolean;
}

export const TraditionLevelSelector: React.FC<TraditionLevelSelectorProps> = ({
  settings,
  onChange,
  compact = false,
}) => {
  const levels: TraditionLevel[] = ['secular', 'traditional', 'observant'];

  return (
    <div dir="rtl" className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {levels.map((lvl) => {
          const meta = TRADITION_LEVEL_META[lvl];
          const active = settings.traditionLevel === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => onChange({ ...settings, traditionLevel: lvl })}
              aria-pressed={active}
              className={`rounded-2xl p-3 text-right border transition-all ${
                active
                  ? 'bg-[#0f5e43] text-white border-[#0f5e43] shadow-sm'
                  : 'bg-white/85 dark:bg-[#0d201a]/85 border-slate-200 dark:border-emerald-900/60 text-slate-900 dark:text-slate-100 hover:border-[#0f5e43]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold">{meta.labelHe}</span>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </div>
              {!compact && (
                <p
                  className={`mt-1 text-[11px] leading-snug ${
                    active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.descHe}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {settings.traditionLevel !== 'secular' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              onChange({ ...settings, prayerAlertsEnabled: !settings.prayerAlertsEnabled })
            }
            aria-pressed={settings.prayerAlertsEnabled}
            className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
              settings.prayerAlertsEnabled
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-900 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-[#10241e] border-slate-200 dark:border-emerald-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {settings.prayerAlertsEnabled ? 'התראות זמני תפילה: פעיל' : 'התראות זמני תפילה: מושתק'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChange({ ...settings, shabbatQuietMode: !settings.shabbatQuietMode })
            }
            aria-pressed={settings.shabbatQuietMode}
            className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
              settings.shabbatQuietMode
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-100 dark:bg-[#10241e] border-slate-200 dark:border-emerald-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>
              {settings.shabbatQuietMode ? 'מצב שבת שקט: פעיל' : 'מצב שבת שקט (קריאה בלבד)'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
