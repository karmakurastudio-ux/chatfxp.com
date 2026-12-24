import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bird, Droplets, VolumeX, Waves, X } from 'lucide-react';

const STORAGE_KEY = 'chatfxp-ambient-nature-v1';

export interface AmbientPrefs {
  waterfallOn: boolean;
  waterfallVol: number;
  birdsOn: boolean;
  birdsVol: number;
}

const DEFAULT_PREFS: AmbientPrefs = {
  waterfallOn: false,
  waterfallVol: 0.45,
  birdsOn: false,
  birdsVol: 0.4,
};

function loadPrefs(): AmbientPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<AmbientPrefs>;
    return {
      // Never auto-start audio on page load before user gesture
      waterfallOn: false,
      waterfallVol:
        typeof p.waterfallVol === 'number' && Number.isFinite(p.waterfallVol)
          ? Math.max(0, Math.min(1, p.waterfallVol))
          : DEFAULT_PREFS.waterfallVol,
      birdsOn: false,
      birdsVol:
        typeof p.birdsVol === 'number' && Number.isFinite(p.birdsVol)
          ? Math.max(0, Math.min(1, p.birdsVol))
          : DEFAULT_PREFS.birdsVol,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: AmbientPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function useAmbientNatureAudio() {
  const [prefs, setPrefs] = useState<AmbientPrefs>(loadPrefs);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const waterfallGainRef = useRef<GainNode | null>(null);
  const waterfallSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const birdsGainRef = useRef<GainNode | null>(null);
  const birdTimerRef = useRef<number | null>(null);

  const ensureAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  // Waterfall loop (filtered brown-pink noise + slow gentle wave modulation)
  useEffect(() => {
    if (!prefs.waterfallOn) {
      if (waterfallSourceRef.current) {
        try {
          waterfallSourceRef.current.stop();
          waterfallSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        waterfallSourceRef.current = null;
      }
      return;
    }

    const ctx = ensureAudioContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 3.0;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680;
    filter.Q.value = 0.45;

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowpass';
    lowShelf.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.value = prefs.waterfallVol * 0.35;

    source.connect(filter);
    filter.connect(lowShelf);
    lowShelf.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    waterfallSourceRef.current = source;
    waterfallGainRef.current = gain;

    return () => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      waterfallSourceRef.current = null;
    };
  }, [prefs.waterfallOn]);

  useEffect(() => {
    if (waterfallGainRef.current && audioCtxRef.current) {
      waterfallGainRef.current.gain.setTargetAtTime(
        prefs.waterfallVol * 0.35,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.waterfallVol]);

  // Gentle Birds loop (random soft melodic dual-tone chirps)
  useEffect(() => {
    if (!prefs.birdsOn) {
      if (birdTimerRef.current) {
        window.clearTimeout(birdTimerRef.current);
        birdTimerRef.current = null;
      }
      return;
    }

    const ctx = ensureAudioContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.value = prefs.birdsVol * 0.22;
    masterGain.connect(ctx.destination);
    birdsGainRef.current = masterGain;

    let cancelled = false;
    const playChirp = () => {
      if (cancelled || !audioCtxRef.current) return;
      const now = ctx.currentTime;
      const notes = 1 + Math.floor(Math.random() * 2);
      const baseFreq = 2200 + Math.random() * 1400;

      for (let i = 0; i < notes; i += 1) {
        const start = now + i * 0.14;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, start);
        osc.frequency.exponentialRampToValueAtTime(
          baseFreq * (1.18 + Math.random() * 0.18),
          start + 0.08,
        );
        env.gain.setValueAtTime(0.0001, start);
        env.gain.exponentialRampToValueAtTime(0.55, start + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(start);
        osc.stop(start + 0.13);
      }

      const nextDelay = 2000 + Math.random() * 4200;
      birdTimerRef.current = window.setTimeout(playChirp, nextDelay);
    };

    playChirp();

    return () => {
      cancelled = true;
      if (birdTimerRef.current) {
        window.clearTimeout(birdTimerRef.current);
        birdTimerRef.current = null;
      }
      try {
        masterGain.disconnect();
      } catch {
        // ignore
      }
    };
  }, [prefs.birdsOn]);

  useEffect(() => {
    if (birdsGainRef.current && audioCtxRef.current) {
      birdsGainRef.current.gain.setTargetAtTime(
        prefs.birdsVol * 0.22,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.birdsVol]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      if (birdTimerRef.current) window.clearTimeout(birdTimerRef.current);
      if (waterfallSourceRef.current) {
        try {
          waterfallSourceRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const updatePrefs = (patch: Partial<AmbientPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  };

  return {
    prefs,
    updatePrefs,
    anyActive: prefs.waterfallOn || prefs.birdsOn,
  };
}

export function AmbientNatureInlineControls({
  prefs,
  updatePrefs,
}: {
  prefs: AmbientPrefs;
  updatePrefs: (patch: Partial<AmbientPrefs>) => void;
}) {
  const anyActive = prefs.waterfallOn || prefs.birdsOn;
  return (
    <div className="space-y-2.5 pt-2">
      {/* Waterfall (מפל) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-[#eef5ee]">
            <Droplets className="w-3.5 h-3.5 text-sky-500" />
            <span>מפל</span>
          </span>
          <button
            type="button"
            onClick={() => updatePrefs({ waterfallOn: !prefs.waterfallOn })}
            aria-pressed={prefs.waterfallOn}
            className={`h-6 px-2.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              prefs.waterfallOn
                ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400'
            }`}
          >
            {prefs.waterfallOn ? 'פעיל' : 'כבוי'}
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={prefs.waterfallVol}
            onChange={(e) => updatePrefs({ waterfallVol: Number(e.target.value) })}
            aria-label="עוצמת קול מפל"
            className="flex-1 h-1 accent-sky-500 cursor-pointer"
          />
          <span className="font-mono tabular-nums w-8 text-left">
            {Math.round(prefs.waterfallVol * 100)}%
          </span>
        </div>
      </div>

      {/* Birds (ציפורים) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-[#eef5ee]">
            <Bird className="w-3.5 h-3.5 text-emerald-500" />
            <span>ציפורים</span>
          </span>
          <button
            type="button"
            onClick={() => updatePrefs({ birdsOn: !prefs.birdsOn })}
            aria-pressed={prefs.birdsOn}
            className={`h-6 px-2.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              prefs.birdsOn
                ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400'
            }`}
          >
            {prefs.birdsOn ? 'פעיל' : 'כבוי'}
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={prefs.birdsVol}
            onChange={(e) => updatePrefs({ birdsVol: Number(e.target.value) })}
            aria-label="עוצמת ציוץ ציפורים"
            className="flex-1 h-1 accent-emerald-500 cursor-pointer"
          />
          <span className="font-mono tabular-nums w-8 text-left">
            {Math.round(prefs.birdsVol * 100)}%
          </span>
        </div>
      </div>

      {anyActive && (
        <button
          type="button"
          onClick={() => updatePrefs({ waterfallOn: false, birdsOn: false })}
          className="w-full h-7 rounded-lg bg-slate-100 dark:bg-[#132922] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-500 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <VolumeX className="w-3 h-3" />
          <span>כבה קולות רקע</span>
        </button>
      )}
    </div>
  );
}

/**
 * Independent Background Nature Soundscape Layer ("קולות רקע").
 * Synthesizes gentle looping Waterfall (filtered pink/brown noise) and Birds (soft dual-tone chirps)
 * via Web Audio API with zero copyrighted assets, zero network failures, and zero coupling to the music deck.
 */
export function AmbientNaturePopover() {
  const [open, setOpen] = useState(false);
  const { prefs, updatePrefs, anyActive } = useAmbientNatureAudio();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ bottom: number; left: number } | null>(null);

  // Close popover on outside click (ignore clicks inside the portaled dialog)
  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clampedLeft = Math.max(12, Math.min(window.innerWidth - 268, rect.left));
      const bottom = Math.max(48, window.innerHeight - rect.top + 10);
      setPopoverPos({ bottom, left: clampedLeft });
    };
    updatePosition();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="קולות רקע"
        title="קולות רקע מהטבע — מפל וציפורים"
        className={`portal-nav-tab h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
          anyActive
            ? 'bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300 font-bold'
            : open
              ? 'portal-nav-tab-active font-bold'
              : 'text-slate-700 dark:text-slate-200'
        }`}
      >
        <Waves className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden xl:inline">קולות רקע</span>
      </button>

      {open &&
        popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            role="dialog"
            aria-label="הגדרות קולות רקע"
            style={{ bottom: `${popoverPos.bottom}px`, left: `${popoverPos.left}px` }}
            className="fixed z-[80] w-64 rounded-2xl bg-[#f4f8f2]/[0.98] dark:bg-[#081c15]/[0.98] border border-[#c3dac0] dark:border-emerald-700/45 shadow-2xl p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#e5ebe3] dark:border-[#1c352c]">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300" />
                <span>קולות רקע (עצמאי מהנגן)</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגור קולות רקע"
                className="w-6 h-6 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132922] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <AmbientNatureInlineControls prefs={prefs} updatePrefs={updatePrefs} />
          </div>,
          document.body,
        )}
    </div>
  );
}

