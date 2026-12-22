import { Mic, MicOff, Pause, Play, Square, Volume2 } from 'lucide-react';
import {
  cycleTtsRate,
  pauseTts,
  resumeTts,
  speakText,
  stopTts,
  useTtsPlayer,
  useVoiceDictation,
  type SpeechLang,
} from '../utils/webSpeech';

interface ListenTtsButtonProps {
  itemId: string;
  title: string;
  text: string;
  compact?: boolean;
  className?: string;
}

/**
 * Subtle icon-first speaker trigger for every story, poem, song lyric, article, and thread.
 * Uses native browser SpeechSynthesis (he-IL / en-US, zero API keys).
 */
export function ListenTtsButton({
  itemId,
  title,
  text,
  compact = false,
  className = '',
}: ListenTtsButtonProps) {
  const tts = useTtsPlayer();
  if (!tts.supported) return null;

  const isThisActive = tts.activeId === itemId && tts.status !== 'idle';
  const isSpeaking = isThisActive && tts.status === 'speaking';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakText({ id: itemId, title, text });
      }}
      aria-label={isSpeaking ? 'השהה הקראה' : 'האזן לטקסט'}
      title={isSpeaking ? 'השהה הקראה' : 'האזן לטקסט (קריינות מובנית)'}
      className={`inline-flex items-center justify-center rounded-lg transition-colors min-h-[36px] min-w-[36px] ${
        compact ? 'h-8 w-8' : 'h-9 w-9'
      } ${
        isThisActive
          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
      } ${className}`}
    >
      {isSpeaking ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
    </button>
  );
}

/**
 * Tiny non-intrusive floating TTS pill shown only while reading aloud.
 * Lets users Play/Pause, Stop, and adjust Speed (1x / 1.25x / 1.5x) while scrolling full-screen.
 */
export function FloatingTtsPill({ offsetBottomClass = 'bottom-16' }: { offsetBottomClass?: string }) {
  const tts = useTtsPlayer();
  if (!tts.supported || tts.status === 'idle' || !tts.activeId) return null;

  const isSpeaking = tts.status === 'speaking';

  return (
    <div
      dir="rtl"
      role="region"
      aria-label="בקרת הקראה קולית"
      className={`fixed left-1/2 -translate-x-1/2 ${offsetBottomClass} z-50 max-w-[92vw] sm:max-w-sm px-2.5 py-1.5 rounded-full bg-slate-950/92 dark:bg-slate-100/95 text-white dark:text-slate-950 shadow-xl backdrop-blur-md border border-slate-800/70 dark:border-slate-300 flex items-center gap-1.5`}
    >
      <Volume2 className="w-3.5 h-3.5 shrink-0 opacity-80" />
      <span className="text-[11px] font-medium truncate max-w-[130px] sm:max-w-[165px]">
        {tts.title}
      </span>

      <div className="flex items-center gap-1 shrink-0 mr-1">
        <button
          type="button"
          onClick={() => (isSpeaking ? pauseTts() : resumeTts())}
          aria-label={isSpeaking ? 'השהה' : 'המשך הקראה'}
          className="h-7 w-7 rounded-full bg-white/15 dark:bg-slate-900/15 hover:bg-white/25 dark:hover:bg-slate-900/25 flex items-center justify-center transition-colors"
        >
          {isSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => cycleTtsRate()}
          aria-label={`מהירות הקראה ${tts.rate}x`}
          title="שנה מהירות הקראה (1x / 1.25x / 1.5x)"
          className="h-7 px-2 rounded-full bg-white/15 dark:bg-slate-900/15 hover:bg-white/25 dark:hover:bg-slate-900/25 text-[11px] font-mono tabular-nums font-semibold transition-colors"
        >
          {tts.rate}x
        </button>

        <button
          type="button"
          onClick={() => stopTts()}
          aria-label="עצור הקראה"
          className="h-7 w-7 rounded-full bg-white/15 dark:bg-slate-900/15 hover:bg-rose-600 hover:text-white flex items-center justify-center transition-colors"
        >
          <Square className="w-3 h-3 fill-current" />
        </button>
      </div>
    </div>
  );
}

interface VoiceMicButtonProps {
  lang: SpeechLang;
  onToggleLang?: () => void;
  onFinalTranscript: (transcript: string) => void;
  onInterimChange?: (interim: string) => void;
  compact?: boolean;
  showLangToggle?: boolean;
  className?: string;
}

/**
 * Zero-API native SpeechRecognition microphone button for Quick Composer & Live Chat.
 * Gracefully shows a brief tooltip if the browser restricts speech recognition.
 */
export function VoiceMicButton({
  lang,
  onToggleLang,
  onFinalTranscript,
  onInterimChange,
  compact = false,
  showLangToggle = false,
  className = '',
}: VoiceMicButtonProps) {
  const { supported, listening, errorNotice, toggleListening } = useVoiceDictation({
    lang,
    onFinalTranscript,
    onInterimTranscript: onInterimChange,
  });

  return (
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      {showLangToggle && supported && onToggleLang && (
        <button
          type="button"
          onClick={onToggleLang}
          title="שפת הכתבה קולית (עברית / English)"
          aria-label="החלף שפת הכתבה"
          className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {lang === 'he-IL' ? 'עב' : 'EN'}
        </button>
      )}
      <button
        type="button"
        onClick={toggleListening}
        aria-label={listening ? 'עצור הכתבה קולית' : 'הכתב בקול (דיבור לטקסט)'}
        aria-pressed={listening}
        title={
          !supported
            ? 'הכתבה קולית אינה נתמכת בדפדפן זה'
            : listening
              ? 'מאזין... לחץ לעצירה'
              : `כתיבה קולית (${lang === 'he-IL' ? 'עברית' : 'English'})`
        }
        className={`inline-flex items-center justify-center rounded-xl transition-colors shrink-0 ${
          compact ? 'h-9 w-8' : 'h-9 w-9'
        } ${
          listening
            ? 'bg-rose-600 text-white shadow-sm'
            : supported
              ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              : 'text-slate-400 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800/60'
        }`}
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>

      {errorNotice && (
        <div
          role="status"
          className="absolute bottom-full mb-1.5 right-0 z-50 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] whitespace-nowrap shadow-lg pointer-events-none"
        >
          {errorNotice}
        </div>
      )}
    </div>
  );
}
