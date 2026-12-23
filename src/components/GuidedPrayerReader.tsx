import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Gauge,
  Music,
  Pause,
  Play,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface WordToken {
  index: number;
  word: string;
  charStart: number;
  charEnd: number;
  lineIndex: number;
}

interface GuidedPrayerReaderProps {
  readerId: string;
  titleHe: string;
  subtitleHe?: string;
  whenToSayHe?: string;
  noteHe?: string;
  womenNoteHe?: string;
  text: string;
  fontSizePx: number;
  autoAdvance: boolean;
  onToggleAutoAdvance: () => void;
  hasNextItem?: boolean;
  nextItemTitleHe?: string;
  autoStartNonce?: number;
  onAutoAdvanceNext?: () => void;
  onCopyText?: () => void;
  onNotify?: (msg: string) => void;
}

function tokenizePrayerText(text: string): {
  tokens: WordToken[];
  lines: WordToken[][];
  spokenText: string;
} {
  const rawLines = text.split('\n');
  const tokens: WordToken[] = [];
  const lines: WordToken[][] = [];
  const spokenParts: string[] = [];
  let cursor = 0;

  rawLines.forEach((rawLine, lineIndex) => {
    const trimmed = rawLine.trim();
    const lineTokens: WordToken[] = [];
    if (trimmed) {
      const words = trimmed.split(/\s+/).filter(Boolean);
      words.forEach((word) => {
        const charStart = cursor;
        const charEnd = cursor + word.length;
        const token: WordToken = {
          index: tokens.length,
          word,
          charStart,
          charEnd,
          lineIndex,
        };
        tokens.push(token);
        lineTokens.push(token);
        spokenParts.push(word);
        cursor = charEnd + 1; // +1 for the single space joiner
      });
    }
    lines.push(lineTokens);
  });

  return {
    tokens,
    lines,
    spokenText: spokenParts.join(' '),
  };
}

function pickHebrewVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'he-il' && /male|asaf|avi|carmit|google/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase() === 'he-il') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('he')) ||
    null
  );
}

function estimateWordMs(word: string, rate: number): number {
  const stripped = word.replace(/[\u0591-\u05C7]/g, '');
  const baseChars = Math.max(2, stripped.length);
  const punctPause = /[.:;!?׃]$/.test(word) ? 260 : /[,،]$/.test(word) ? 140 : 0;
  const rawMs = 190 + baseChars * 58 + punctPause;
  return Math.max(240, Math.round(rawMs / Math.max(0.55, rate)));
}

export const GuidedPrayerReader: React.FC<GuidedPrayerReaderProps> = ({
  readerId,
  titleHe,
  subtitleHe,
  whenToSayHe,
  noteHe,
  womenNoteHe,
  text,
  fontSizePx,
  autoAdvance,
  onToggleAutoAdvance,
  hasNextItem = false,
  nextItemTitleHe,
  autoStartNonce = 0,
  onAutoAdvanceNext,
  onCopyText,
  onNotify,
}) => {
  const { tokens, lines } = useMemo(() => tokenizePrayerText(text), [text]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [speedMode, setSpeedMode] = useState<'slow' | 'normal'>('slow');
  const [ambientOn, setAmbientOn] = useState(false);

  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const fallbackTimerRef = useRef<number | null>(null);
  const boundaryCheckTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const boundaryFiredRef = useRef(false);
  const utteranceSessionRef = useRef(0);
  const activeIdxRef = useRef(-1);
  const lastAutoStartNonceRef = useRef(autoStartNonce);

  // Subtle Web Audio harmonic ambient pad (zero external files)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);
  const ambientOscsRef = useRef<OscillatorNode[]>([]);

  const speechRate = speedMode === 'slow' ? 0.78 : 0.98;
  const speechPitch = 0.7;

  const clearTimers = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (boundaryCheckTimerRef.current !== null) {
      window.clearTimeout(boundaryCheckTimerRef.current);
      boundaryCheckTimerRef.current = null;
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const stopAmbientSound = useCallback(() => {
    try {
      const ctx = audioCtxRef.current;
      const gain = ambientGainRef.current;
      if (ctx && gain) {
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      }
      window.setTimeout(() => {
        ambientOscsRef.current.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // ignore
          }
        });
        ambientOscsRef.current = [];
        if (audioCtxRef.current) {
          void audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
          ambientGainRef.current = null;
        }
      }, 220);
    } catch {
      // ignore Web Audio cleanup errors
    }
  }, []);

  const startAmbientSound = useCallback(() => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      stopAmbientSound();
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + 1.1);

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Calm warm harmonic fifth (D3 + A3 + F#3 soft shimmer)
      const freqs = [146.83, 220.0, 185.0];
      const oscs = freqs.map((hz, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        const oscGain = ctx.createGain();
        oscGain.gain.value = i === 0 ? 0.55 : i === 1 ? 0.3 : 0.15;
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        return osc;
      });

      audioCtxRef.current = ctx;
      ambientGainRef.current = masterGain;
      ambientOscsRef.current = oscs;
    } catch {
      // ignore autoplay blocks
    }
  }, [stopAmbientSound]);

  const stopReading = useCallback(
    (resetWord = true) => {
      utteranceSessionRef.current += 1;
      clearTimers();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      stopAmbientSound();
      setIsPlaying(false);
      setIsPaused(false);
      if (resetWord) {
        activeIdxRef.current = -1;
        setActiveWordIdx(-1);
      }
    },
    [clearTimers, stopAmbientSound],
  );

  // Clean up on unmount or when readerId/text changes
  useEffect(() => {
    stopReading(true);
    return () => {
      stopReading(true);
    };
  }, [readerId, text, stopReading]);

  // Keep ambient audio synced when toggled mid-playback
  useEffect(() => {
    if (isPlaying && !isPaused && ambientOn) {
      startAmbientSound();
    } else {
      stopAmbientSound();
    }
  }, [ambientOn, isPlaying, isPaused, startAmbientSound, stopAmbientSound]);

  // Smoothly scroll the active karaoke word into center view
  useEffect(() => {
    if (activeWordIdx < 0) return;
    const el = wordRefs.current[activeWordIdx];
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [activeWordIdx]);

  const scheduleFallbackStepper = useCallback(
    (startIndex: number, sessionId: number, rate: number) => {
      const step = (idx: number) => {
        if (utteranceSessionRef.current !== sessionId || boundaryFiredRef.current) return;
        if (idx >= tokens.length) return;
        activeIdxRef.current = idx;
        setActiveWordIdx(idx);
        const waitMs = estimateWordMs(tokens[idx].word, rate);
        fallbackTimerRef.current = window.setTimeout(() => step(idx + 1), waitMs);
      };
      step(startIndex);
    },
    [tokens],
  );

  const startFromWordIndex = useCallback(
    (startIndex: number, overrideRate?: number) => {
      if (!tokens.length) return;
      const safeStart = Math.max(0, Math.min(startIndex, tokens.length - 1));
      const useRate = overrideRate ?? speechRate;

      utteranceSessionRef.current += 1;
      const sessionId = utteranceSessionRef.current;
      clearTimers();
      boundaryFiredRef.current = false;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }

      const sliceTokens = tokens.slice(safeStart);
      const sliceText = sliceTokens.map((t) => t.word).join(' ');
      const baseOffset = sliceTokens[0].charStart;

      activeIdxRef.current = safeStart;
      setActiveWordIdx(safeStart);
      setIsPlaying(true);
      setIsPaused(false);

      const handleNaturalFinish = () => {
        if (utteranceSessionRef.current !== sessionId) return;
        clearTimers();
        setIsPlaying(false);
        setIsPaused(false);
        activeIdxRef.current = tokens.length - 1;
        setActiveWordIdx(tokens.length - 1);
        if (autoAdvance && hasNextItem && onAutoAdvanceNext) {
          advanceTimerRef.current = window.setTimeout(() => {
            if (utteranceSessionRef.current === sessionId) {
              onAutoAdvanceNext();
            }
          }, 1100);
        }
      };

      const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
      if (!synthSupported) {
        onNotify?.('הדפדפן ללא קול מובנה — מפעיל קריאה חזותית מודרכת מילה-אחר-מילה');
        const visualStep = (idx: number) => {
          if (utteranceSessionRef.current !== sessionId) return;
          if (idx >= tokens.length) {
            handleNaturalFinish();
            return;
          }
          activeIdxRef.current = idx;
          setActiveWordIdx(idx);
          fallbackTimerRef.current = window.setTimeout(
            () => visualStep(idx + 1),
            estimateWordMs(tokens[idx].word, useRate),
          );
        };
        visualStep(safeStart);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(sliceText);
      utterance.lang = 'he-IL';
      utterance.rate = useRate;
      utterance.pitch = speechPitch;
      const heVoice = pickHebrewVoice();
      if (heVoice) utterance.voice = heVoice;

      utterance.onboundary = (ev: SpeechSynthesisEvent) => {
        if (utteranceSessionRef.current !== sessionId) return;
        if (typeof ev.charIndex !== 'number') return;
        boundaryFiredRef.current = true;
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        const absChar = baseOffset + ev.charIndex;
        let matchedIdx = safeStart;
        for (let i = safeStart; i < tokens.length; i += 1) {
          if (absChar >= tokens[i].charStart && absChar <= tokens[i].charEnd + 1) {
            matchedIdx = i;
            break;
          }
          if (tokens[i].charStart > absChar) {
            matchedIdx = Math.max(safeStart, i - 1);
            break;
          }
          matchedIdx = i;
        }
        activeIdxRef.current = matchedIdx;
        setActiveWordIdx(matchedIdx);
      };

      utterance.onend = () => {
        handleNaturalFinish();
      };

      utterance.onerror = () => {
        if (utteranceSessionRef.current !== sessionId) return;
        clearTimers();
        setIsPlaying(false);
        setIsPaused(false);
      };

      // Fallback timer when browser Hebrew TTS doesn't emit onboundary events
      boundaryCheckTimerRef.current = window.setTimeout(() => {
        if (utteranceSessionRef.current === sessionId && !boundaryFiredRef.current) {
          scheduleFallbackStepper(Math.min(safeStart + 1, tokens.length - 1), sessionId, useRate);
        }
      }, 650);

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        scheduleFallbackStepper(safeStart, sessionId, useRate);
      }
    },
    [
      tokens,
      speechRate,
      speechPitch,
      clearTimers,
      autoAdvance,
      hasNextItem,
      onAutoAdvanceNext,
      onNotify,
      scheduleFallbackStepper,
    ],
  );

  // Auto-start reading when parent auto-advances to the next prayer/perek
  useEffect(() => {
    if (autoStartNonce > 0 && autoStartNonce !== lastAutoStartNonceRef.current) {
      lastAutoStartNonceRef.current = autoStartNonce;
      const id = window.setTimeout(() => startFromWordIndex(0), 180);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [autoStartNonce, startFromWordIndex]);

  const handleTogglePlayPause = () => {
    if (!isPlaying) {
      const startAt = activeWordIdx >= 0 && activeWordIdx < tokens.length - 1 ? activeWordIdx : 0;
      startFromWordIndex(startAt);
      return;
    }

    if (isPaused) {
      // Resume smoothly from the paused word
      startFromWordIndex(Math.max(0, activeIdxRef.current));
      return;
    }

    // Pause cleanly (cancel speech but keep activeWordIdx so resume continues right there)
    utteranceSessionRef.current += 1;
    clearTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsPaused(true);
  };

  const handleToggleSpeed = () => {
    const nextMode = speedMode === 'slow' ? 'normal' : 'slow';
    const nextRate = nextMode === 'slow' ? 0.78 : 0.98;
    setSpeedMode(nextMode);
    if (isPlaying && !isPaused) {
      startFromWordIndex(Math.max(0, activeIdxRef.current), nextRate);
    }
  };

  const progressPct =
    tokens.length > 0 && activeWordIdx >= 0
      ? Math.min(100, Math.round(((activeWordIdx + 1) / tokens.length) * 100))
      : 0;

  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-white/95 dark:bg-[#091c23]/95 border border-sky-200/75 dark:border-sky-500/25 shadow-sm overflow-hidden"
    >
      {/* Top Reader Title + One-Tap Guided Auto-Play Controls */}
      <div className="p-4 sm:p-5 bg-gradient-to-l from-amber-50/80 via-white/90 to-sky-50/70 dark:from-[#162120]/90 dark:via-[#0b1f27]/95 dark:to-[#0c2432]/90 border-b border-slate-200/70 dark:border-sky-900/45 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-snug">
              {titleHe}
            </h3>
            {subtitleHe && (
              <p className="text-xs text-slate-600 dark:text-slate-300">{subtitleHe}</p>
            )}
            {whenToSayHe && (
              <p className="text-[11.5px] text-[#0f5e43] dark:text-emerald-300 font-semibold pt-0.5">
                מתי אומרים: {whenToSayHe}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onCopyText && (
              <button
                type="button"
                onClick={onCopyText}
                className="h-9 px-3 rounded-xl bg-white/90 dark:bg-[#102630] border border-slate-200 dark:border-sky-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-sky-500 inline-flex items-center gap-1.5 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>העתק</span>
              </button>
            )}
          </div>
        </div>

        {/* One-Tap Guided Auto-Play Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayPause}
              className={`min-h-[42px] px-4 rounded-2xl text-xs sm:text-[13px] font-extrabold inline-flex items-center gap-2 shadow-sm transition-all whitespace-nowrap ${
                isPlaying && !isPaused
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  : 'bg-[#0f5e43] hover:bg-[#0b4b35] text-white'
              }`}
            >
              {isPlaying && !isPaused ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>השהה קריאה</span>
                </>
              ) : isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>המשך קריאה</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>הפעל קריאה</span>
                </>
              )}
            </button>

            {(isPlaying || activeWordIdx >= 0) && (
              <button
                type="button"
                onClick={() => stopReading(true)}
                aria-label="עצור ואפס קריאה"
                title="עצור ואפס קריאה"
                className="h-10 w-10 rounded-xl bg-white/90 dark:bg-[#102630] border border-slate-200 dark:border-sky-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-400 flex items-center justify-center transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            )}

            {/* Speed Toggle: איטי (0.78) / רגיל (0.98) */}
            <button
              type="button"
              onClick={handleToggleSpeed}
              title="מהירות קריינות עמוקה ורגועה"
              className="h-10 px-3 rounded-xl bg-white/90 dark:bg-[#102630] border border-slate-200 dark:border-sky-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-sky-500 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Gauge className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>קצב: {speedMode === 'slow' ? 'איטי' : 'רגיל'}</span>
            </button>

            {/* Optional Subtle Web Audio Ambient Toggle */}
            <button
              type="button"
              onClick={() => setAmbientOn((v) => !v)}
              aria-pressed={ambientOn}
              title="צליל רקע רגוע ועדין בזמן ההאזנה"
              className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                ambientOn
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white/90 dark:bg-[#102630] border-slate-200 dark:border-sky-800 text-slate-700 dark:text-slate-200 hover:border-sky-500'
              }`}
            >
              {ambientOn ? <Volume2 className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
              <span>רקע רגוע</span>
            </button>
          </div>

          {/* Compact Auto-Advance Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={autoAdvance}
              onClick={onToggleAutoAdvance}
              className={`h-9 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                autoAdvance
                  ? 'bg-emerald-600/15 border-emerald-500/50 text-[#0f5e43] dark:text-emerald-300'
                  : 'bg-white/80 dark:bg-[#102630] border-slate-200 dark:border-sky-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>מעבר אוטומטי להבא</span>
            </button>

            {hasNextItem && onAutoAdvanceNext && (
              <button
                type="button"
                onClick={onAutoAdvanceNext}
                title={nextItemTitleHe ? `עבור אל: ${nextItemTitleHe}` : 'לתפילה הבאה'}
                className="h-9 px-2.5 rounded-xl bg-white/90 dark:bg-[#102630] border border-slate-200 dark:border-sky-800 text-[11.5px] font-bold text-sky-700 dark:text-sky-300 hover:border-sky-500 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>הבא</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Thin Live Karaoke Progress Bar */}
        {activeWordIdx >= 0 && (
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-sky-950/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-amber-500 to-sky-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>
                מילה {activeWordIdx + 1} מתוך {tokens.length} · לחצו על כל מילה לקפיצה מיידית
              </span>
              <span>{progressPct}%</span>
            </div>
          </div>
        )}
      </div>

      {/* Biblical Typography & Word-by-Word Karaoke Body */}
      <div className="p-5 sm:p-7 space-y-4">
        <div
          style={{ fontSize: `${fontSizePx}px` }}
          className="biblical-prayer-text text-slate-950 dark:text-amber-50 space-y-2.5 select-text"
        >
          {lines.map((lineTokens, lineIdx) => (
            <p key={lineIdx} className="m-0">
              {lineTokens.map((tok) => {
                const isActive = tok.index === activeWordIdx;
                const isUnread = activeWordIdx >= 0 && tok.index > activeWordIdx;
                const isRead = activeWordIdx >= 0 && tok.index < activeWordIdx;

                return (
                  <React.Fragment key={tok.index}>
                    <span
                      ref={(el) => {
                        wordRefs.current[tok.index] = el;
                      }}
                      onClick={() => startFromWordIndex(tok.index)}
                      title="לחצו להתחיל קריאה ממילה זו"
                      className={`karaoke-word ${
                        isActive
                          ? 'karaoke-word-active'
                          : isUnread
                            ? 'karaoke-word-unread'
                            : isRead
                              ? 'karaoke-word-read'
                              : ''
                      }`}
                    >
                      {tok.word}
                    </span>{' '}
                  </React.Fragment>
                );
              })}
            </p>
          ))}
        </div>

        {/* Dedicated Women's Wording Note (when applicable, e.g., Modeh Ani / Birchot HaShachar) */}
        {womenNoteHe && (
          <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-700/40 px-4 py-3 text-xs sm:text-[13px] text-amber-950 dark:text-amber-100 leading-relaxed">
            <span className="biblical-prayer-text text-sm sm:text-base block">{womenNoteHe}</span>
          </div>
        )}

        {/* Calm Practical Note */}
        {noteHe && (
          <div className="pt-3 border-t border-slate-200/70 dark:border-sky-900/40 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>{noteHe}</span>
            {ambientOn && !isPlaying && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                <VolumeX className="w-3 h-3" />
                <span>רקע יופעל בלחיצה על הפעל קריאה</span>
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
