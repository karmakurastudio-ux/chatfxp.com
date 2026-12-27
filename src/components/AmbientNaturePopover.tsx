import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bird,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coffee,
  Droplets,
  Flame,
  Moon,
  Pause,
  Play,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Timer,
  TrainFront,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'chatfxp-ambient-soundboard-v3';

export type SoundboardChannelId =
  | 'ocean'
  | 'birds'
  | 'fireplace'
  | 'rainforest'
  | 'cafe'
  | 'whiteNoise'
  | 'night'
  | 'train'
  | 'waterfall'
  | 'frogs';

export type SoundboardPresetId =
  | 'focus'
  | 'calm'
  | 'night'
  | 'jungle_default'
  | 'full_jungle'
  | 'rain_fire'
  | 'tropical_beach'
  | 'birds_only'
  | 'silence';

export type SleepTimerOption = 0 | 15 | 30 | 60;

export const SLEEP_TIMER_OPTIONS: ReadonlyArray<{ minutes: SleepTimerOption; labelHe: string }> = [
  { minutes: 0, labelHe: 'כבוי' },
  { minutes: 15, labelHe: "15 דק'" },
  { minutes: 30, labelHe: "30 דק'" },
  { minutes: 60, labelHe: "60 דק'" },
];

export interface AmbientPrefs {
  masterEnabled: boolean;
  masterVol: number;
  waterfallOn: boolean;
  waterfallVol: number;
  birdsOn: boolean;
  birdsVol: number;
  rainforestOn: boolean;
  rainforestVol: number;
  oceanOn: boolean;
  oceanVol: number;
  fireplaceOn: boolean;
  fireplaceVol: number;
  frogsOn: boolean;
  frogsVol: number;
  cafeOn: boolean;
  cafeVol: number;
  whiteNoiseOn: boolean;
  whiteNoiseVol: number;
  nightOn: boolean;
  nightVol: number;
  trainOn: boolean;
  trainVol: number;
}

const DEFAULT_PREFS: AmbientPrefs = {
  masterEnabled: true,
  masterVol: 0.72,
  waterfallOn: true,
  waterfallVol: 0.36,
  birdsOn: true,
  birdsVol: 0.46,
  rainforestOn: false,
  rainforestVol: 0.38,
  oceanOn: false,
  oceanVol: 0.44,
  fireplaceOn: false,
  fireplaceVol: 0.45,
  frogsOn: false,
  frogsVol: 0.32,
  cafeOn: false,
  cafeVol: 0.42,
  whiteNoiseOn: false,
  whiteNoiseVol: 0.38,
  nightOn: false,
  nightVol: 0.44,
  trainOn: false,
  trainVol: 0.44,
};

const ALL_CHANNELS_OFF: Partial<AmbientPrefs> = {
  waterfallOn: false,
  birdsOn: false,
  rainforestOn: false,
  oceanOn: false,
  fireplaceOn: false,
  frogsOn: false,
  cafeOn: false,
  whiteNoiseOn: false,
  nightOn: false,
  trainOn: false,
};

function clamp01(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.min(1, val))
    : fallback;
}

function loadPrefs(): AmbientPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('chatfxp-ambient-soundboard-v2');
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<AmbientPrefs>;
    return {
      masterEnabled:
        typeof p.masterEnabled === 'boolean' ? p.masterEnabled : DEFAULT_PREFS.masterEnabled,
      masterVol: clamp01(p.masterVol, DEFAULT_PREFS.masterVol),
      waterfallOn: typeof p.waterfallOn === 'boolean' ? p.waterfallOn : DEFAULT_PREFS.waterfallOn,
      waterfallVol: clamp01(p.waterfallVol, DEFAULT_PREFS.waterfallVol),
      birdsOn: typeof p.birdsOn === 'boolean' ? p.birdsOn : DEFAULT_PREFS.birdsOn,
      birdsVol: clamp01(p.birdsVol, DEFAULT_PREFS.birdsVol),
      rainforestOn:
        typeof p.rainforestOn === 'boolean' ? p.rainforestOn : DEFAULT_PREFS.rainforestOn,
      rainforestVol: clamp01(p.rainforestVol, DEFAULT_PREFS.rainforestVol),
      oceanOn: typeof p.oceanOn === 'boolean' ? p.oceanOn : DEFAULT_PREFS.oceanOn,
      oceanVol: clamp01(p.oceanVol, DEFAULT_PREFS.oceanVol),
      fireplaceOn: typeof p.fireplaceOn === 'boolean' ? p.fireplaceOn : DEFAULT_PREFS.fireplaceOn,
      fireplaceVol: clamp01(p.fireplaceVol, DEFAULT_PREFS.fireplaceVol),
      frogsOn: typeof p.frogsOn === 'boolean' ? p.frogsOn : DEFAULT_PREFS.frogsOn,
      frogsVol: clamp01(p.frogsVol, DEFAULT_PREFS.frogsVol),
      cafeOn: typeof p.cafeOn === 'boolean' ? p.cafeOn : DEFAULT_PREFS.cafeOn,
      cafeVol: clamp01(p.cafeVol, DEFAULT_PREFS.cafeVol),
      whiteNoiseOn:
        typeof p.whiteNoiseOn === 'boolean' ? p.whiteNoiseOn : DEFAULT_PREFS.whiteNoiseOn,
      whiteNoiseVol: clamp01(p.whiteNoiseVol, DEFAULT_PREFS.whiteNoiseVol),
      nightOn: typeof p.nightOn === 'boolean' ? p.nightOn : DEFAULT_PREFS.nightOn,
      nightVol: clamp01(p.nightVol, DEFAULT_PREFS.nightVol),
      trainOn: typeof p.trainOn === 'boolean' ? p.trainOn : DEFAULT_PREFS.trainOn,
      trainVol: clamp01(p.trainVol, DEFAULT_PREFS.trainVol),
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
    // ignore storage quota
  }
}

function createLoopNoiseBuffer(
  ctx: AudioContext,
  kind: 'brown' | 'pink' | 'white',
  seconds = 5,
): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    if (kind === 'white') {
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.24;
      }
    } else if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.028 * white) / 1.028;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.8));
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.052;
        b6 = white * 0.115926;
      }
    }
    const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.05), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
    }
  }
  return buffer;
}

function playRichBirdPhrase(ctx: AudioContext, dest: AudioNode, intensity = 1): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const species = Math.floor(Math.random() * 3);

  if (species === 0) {
    const notes = 2 + Math.floor(Math.random() * 2);
    const baseFreq = 2150 + Math.random() * 1150;
    for (let i = 0; i < notes; i += 1) {
      const start = now + i * 0.145;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq * (1.2 + Math.random() * 0.16),
        start + 0.065,
      );
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, start + 0.12);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.45 * intensity, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.125);
      osc.connect(env);
      env.connect(dest);
      osc.start(start);
      osc.stop(start + 0.135);
    }
  } else if (species === 1) {
    const baseFreq = 1650 + Math.random() * 550;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.05, now + 0.28);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.28 * intensity, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.32);
  } else {
    const baseFreq = 2900 + Math.random() * 900;
    for (let i = 0; i < 2; i += 1) {
      const start = now + i * 0.1;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * (i === 0 ? 1 : 1.12), start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, start + 0.075);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.32 * intensity, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);
      osc.connect(env);
      env.connect(dest);
      osc.start(start);
      osc.stop(start + 0.09);
    }
  }
}

function playBambooOrFrogPhrase(ctx: AudioContext, dest: AudioNode): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (Math.random() < 0.58) {
    for (let i = 0; i < 2; i += 1) {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + Math.random() * 65, t);
      osc.frequency.exponentialRampToValueAtTime(780 + Math.random() * 90, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.35, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  } else {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.3, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.9);
  }
}

function playFireplacePop(ctx: AudioContext, dest: AudioNode): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const dur = 0.018 + Math.random() * 0.026;
  const samples = Math.max(64, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < samples; i += 1) {
    const env = Math.pow(1 - i / samples, 2.3);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1150 + Math.random() * 2000;
  bp.Q.value = 1.5;
  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.24 + Math.random() * 0.25, now);
  popGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp);
  bp.connect(popGain);
  popGain.connect(dest);
  src.start(now);
  src.stop(now + dur + 0.01);
}

/** Soft Tel Aviv cafe clink (delicate espresso cup / spoon chime) */
function playCafeClink(ctx: AudioContext, dest: AudioNode): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const baseFreq = 2450 + Math.random() * 900;
  [1, 1.48].forEach((mult, idx) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * mult, now + idx * 0.018);
    env.gain.setValueAtTime(0.0001, now + idx * 0.018);
    env.gain.linearRampToValueAtTime(idx === 0 ? 0.08 : 0.045, now + idx * 0.018 + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.018 + 0.17);
    osc.connect(env);
    env.connect(dest);
    osc.start(now + idx * 0.018);
    osc.stop(now + idx * 0.018 + 0.19);
  });
}

/** Gentle night cricket pulse (rhythmic 3-pulse chirp) */
function playNightCricketPhrase(ctx: AudioContext, dest: AudioNode): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const carrierFreq = 3950 + Math.random() * 450;
  const pulses = 3 + Math.floor(Math.random() * 2);
  for (let i = 0; i < pulses; i += 1) {
    const start = now + i * 0.068;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(carrierFreq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.11, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);
    osc.connect(env);
    env.connect(dest);
    osc.start(start);
    osc.stop(start + 0.055);
  }
}

/** Soft rhythmic rail clack-clack double thud for train ride */
function playTrainRailClack(ctx: AudioContext, dest: AudioNode): void {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  [0, 0.16].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(idx === 0 ? 96 : 82, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.085);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(idx === 0 ? 0.19 : 0.14, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(env);
    env.connect(dest);
    osc.start(t);
    osc.stop(t + 0.12);
  });
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function useAmbientNatureAudio() {
  const [prefs, setPrefs] = useState<AmbientPrefs>(loadPrefs);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [sleepTimerMinutes, setSleepTimerMinutesState] = useState<SleepTimerOption>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const waterfallGainRef = useRef<GainNode | null>(null);
  const waterfallSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const rainforestGainRef = useRef<GainNode | null>(null);
  const rainforestSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const oceanGainRef = useRef<GainNode | null>(null);
  const oceanSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const oceanLfoRef = useRef<OscillatorNode | null>(null);

  const fireplaceGainRef = useRef<GainNode | null>(null);
  const fireplaceSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fireplaceTimerRef = useRef<number | null>(null);

  const birdsGainRef = useRef<GainNode | null>(null);
  const birdTimerRef = useRef<number | null>(null);

  const frogsGainRef = useRef<GainNode | null>(null);
  const frogTimerRef = useRef<number | null>(null);

  const cafeGainRef = useRef<GainNode | null>(null);
  const cafeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const cafeLfoRef = useRef<OscillatorNode | null>(null);
  const cafeTimerRef = useRef<number | null>(null);

  const whiteNoiseGainRef = useRef<GainNode | null>(null);
  const whiteNoiseSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const nightGainRef = useRef<GainNode | null>(null);
  const nightSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const nightTimerRef = useRef<number | null>(null);

  const trainGainRef = useRef<GainNode | null>(null);
  const trainSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const trainTimerRef = useRef<number | null>(null);

  const ensureAudioGraph = useCallback((): { ctx: AudioContext; master: GainNode } | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (!masterGainRef.current) {
      const master = ctx.createGain();
      master.gain.value = prefs.masterEnabled ? prefs.masterVol : 0;
      master.connect(ctx.destination);
      masterGainRef.current = master;
    }
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') setAudioUnlocked(true);
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      setAudioUnlocked(true);
    }
    return { ctx, master: masterGainRef.current };
  }, [prefs.masterEnabled, prefs.masterVol]);

  const anyChannelEnabled =
    prefs.waterfallOn ||
    prefs.birdsOn ||
    prefs.rainforestOn ||
    prefs.oceanOn ||
    prefs.fireplaceOn ||
    prefs.frogsOn ||
    prefs.cafeOn ||
    prefs.whiteNoiseOn ||
    prefs.nightOn ||
    prefs.trainOn;

  const activeChannelCount = [
    prefs.waterfallOn,
    prefs.birdsOn,
    prefs.rainforestOn,
    prefs.oceanOn,
    prefs.fireplaceOn,
    prefs.frogsOn,
    prefs.cafeOn,
    prefs.whiteNoiseOn,
    prefs.nightOn,
    prefs.trainOn,
  ].filter(Boolean).length;

  const anyActive = prefs.masterEnabled && anyChannelEnabled;

  // Sleep timer countdown — cleanly pauses ambient playback when elapsed
  const setSleepTimerMinutes = useCallback((minutes: SleepTimerOption) => {
    setSleepTimerMinutesState(minutes);
    setSleepRemainingSec(minutes > 0 ? minutes * 60 : 0);
  }, []);

  useEffect(() => {
    if (sleepTimerMinutes === 0 || sleepRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          setSleepTimerMinutesState(0);
          setPrefs((curr) => {
            const next = { ...curr, masterEnabled: false };
            savePrefs(next);
            return next;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimerMinutes, sleepRemainingSec > 0]);

  // Seamless one-time browser gesture unlock
  useEffect(() => {
    if (!anyActive || audioUnlocked) return;
    const unlock = () => {
      const graph = ensureAudioGraph();
      if (graph && graph.ctx.state === 'suspended') {
        void graph.ctx
          .resume()
          .then(() => {
            if (graph.ctx.state === 'running') setAudioUnlocked(true);
          })
          .catch(() => {});
      } else if (graph && graph.ctx.state === 'running') {
        setAudioUnlocked(true);
      }
    };
    unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, [anyActive, audioUnlocked, ensureAudioGraph]);

  // Master gain smooth sync
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      const target = prefs.masterEnabled ? prefs.masterVol : 0;
      masterGainRef.current.gain.setTargetAtTime(target, audioCtxRef.current.currentTime, 0.08);
    }
  }, [prefs.masterEnabled, prefs.masterVol]);

  // 1. Waterfall Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.waterfallOn) {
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
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'brown', 4);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 660;
    filter.Q.value = 0.45;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1750;

    const gain = ctx.createGain();
    gain.gain.value = prefs.waterfallVol * 0.34;

    source.connect(filter);
    filter.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(master);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.waterfallOn]);

  useEffect(() => {
    if (waterfallGainRef.current && audioCtxRef.current) {
      waterfallGainRef.current.gain.setTargetAtTime(
        prefs.waterfallVol * 0.34,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.waterfallVol]);

  // 2. Tropical Birds Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.birdsOn) {
      if (birdTimerRef.current) {
        window.clearTimeout(birdTimerRef.current);
        birdTimerRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const gain = ctx.createGain();
    gain.gain.value = prefs.birdsVol * 0.24;
    gain.connect(master);
    birdsGainRef.current = gain;

    let cancelled = false;
    const schedule = (initial = false) => {
      if (cancelled || !audioCtxRef.current) return;
      if (!initial) {
        playRichBirdPhrase(ctx, gain, 1);
      }
      const nextDelay = initial ? 1200 + Math.random() * 1400 : 2100 + Math.random() * 4100;
      birdTimerRef.current = window.setTimeout(() => schedule(false), nextDelay);
    };
    schedule(true);

    return () => {
      cancelled = true;
      if (birdTimerRef.current) {
        window.clearTimeout(birdTimerRef.current);
        birdTimerRef.current = null;
      }
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.birdsOn]);

  useEffect(() => {
    if (birdsGainRef.current && audioCtxRef.current) {
      birdsGainRef.current.gain.setTargetAtTime(
        prefs.birdsVol * 0.24,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.birdsVol]);

  // 3. Calm Rain Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.rainforestOn) {
      if (rainforestSourceRef.current) {
        try {
          rainforestSourceRef.current.stop();
          rainforestSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        rainforestSourceRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'pink', 5);
    source.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 380;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;

    const gain = ctx.createGain();
    gain.gain.value = prefs.rainforestVol * 0.48;

    source.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    source.start();

    rainforestSourceRef.current = source;
    rainforestGainRef.current = gain;

    return () => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      rainforestSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.rainforestOn]);

  useEffect(() => {
    if (rainforestGainRef.current && audioCtxRef.current) {
      rainforestGainRef.current.gain.setTargetAtTime(
        prefs.rainforestVol * 0.48,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.rainforestVol]);

  // 4. Ocean Waves Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.oceanOn) {
      if (oceanSourceRef.current) {
        try {
          oceanSourceRef.current.stop();
          oceanSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        oceanSourceRef.current = null;
      }
      if (oceanLfoRef.current) {
        try {
          oceanLfoRef.current.stop();
          oceanLfoRef.current.disconnect();
        } catch {
          // ignore
        }
        oceanLfoRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'brown', 6);
    source.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 720;

    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.6;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.12;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.35;
    lfo.connect(lfoDepth);
    lfoDepth.connect(swellGain.gain);

    const volGain = ctx.createGain();
    volGain.gain.value = prefs.oceanVol * 0.44;

    source.connect(lp);
    lp.connect(swellGain);
    swellGain.connect(volGain);
    volGain.connect(master);

    source.start();
    lfo.start();

    oceanSourceRef.current = source;
    oceanLfoRef.current = lfo;
    oceanGainRef.current = volGain;

    return () => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // ignore
      }
      oceanSourceRef.current = null;
      oceanLfoRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.oceanOn]);

  useEffect(() => {
    if (oceanGainRef.current && audioCtxRef.current) {
      oceanGainRef.current.gain.setTargetAtTime(
        prefs.oceanVol * 0.44,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.oceanVol]);

  // 5. Warm Fireplace Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.fireplaceOn) {
      if (fireplaceTimerRef.current) {
        window.clearTimeout(fireplaceTimerRef.current);
        fireplaceTimerRef.current = null;
      }
      if (fireplaceSourceRef.current) {
        try {
          fireplaceSourceRef.current.stop();
          fireplaceSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        fireplaceSourceRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'brown', 5);
    source.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 155;

    const gain = ctx.createGain();
    gain.gain.value = prefs.fireplaceVol * 0.46;

    source.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    source.start();

    fireplaceSourceRef.current = source;
    fireplaceGainRef.current = gain;

    let cancelled = false;
    const schedulePop = () => {
      if (cancelled) return;
      playFireplacePop(ctx, gain);
      fireplaceTimerRef.current = window.setTimeout(schedulePop, 300 + Math.random() * 1100);
    };
    fireplaceTimerRef.current = window.setTimeout(schedulePop, 450);

    return () => {
      cancelled = true;
      if (fireplaceTimerRef.current) {
        window.clearTimeout(fireplaceTimerRef.current);
        fireplaceTimerRef.current = null;
      }
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      fireplaceSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.fireplaceOn]);

  useEffect(() => {
    if (fireplaceGainRef.current && audioCtxRef.current) {
      fireplaceGainRef.current.gain.setTargetAtTime(
        prefs.fireplaceVol * 0.46,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.fireplaceVol]);

  // 6. Tree Frogs & Bamboo Chimes Channel
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.frogsOn) {
      if (frogTimerRef.current) {
        window.clearTimeout(frogTimerRef.current);
        frogTimerRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const gain = ctx.createGain();
    gain.gain.value = prefs.frogsVol * 0.22;
    gain.connect(master);
    frogsGainRef.current = gain;

    let cancelled = false;
    const schedule = () => {
      if (cancelled) return;
      playBambooOrFrogPhrase(ctx, gain);
      frogTimerRef.current = window.setTimeout(schedule, 3600 + Math.random() * 5400);
    };
    frogTimerRef.current = window.setTimeout(schedule, 1500);

    return () => {
      cancelled = true;
      if (frogTimerRef.current) {
        window.clearTimeout(frogTimerRef.current);
        frogTimerRef.current = null;
      }
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.frogsOn]);

  useEffect(() => {
    if (frogsGainRef.current && audioCtxRef.current) {
      frogsGainRef.current.gain.setTargetAtTime(
        prefs.frogsVol * 0.22,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.frogsVol]);

  // 7. Tel Aviv Cafe Murmur (`בית קפה בתל אביב`)
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.cafeOn) {
      if (cafeTimerRef.current) {
        window.clearTimeout(cafeTimerRef.current);
        cafeTimerRef.current = null;
      }
      if (cafeSourceRef.current) {
        try {
          cafeSourceRef.current.stop();
          cafeSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        cafeSourceRef.current = null;
      }
      if (cafeLfoRef.current) {
        try {
          cafeLfoRef.current.stop();
          cafeLfoRef.current.disconnect();
        } catch {
          // ignore
        }
        cafeLfoRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'pink', 6);
    source.loop = true;

    // Warm voice-band murmur shaping (320Hz–1100Hz)
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540;
    bp.Q.value = 0.85;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 1280;

    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.72;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.24;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.22;
    lfo.connect(lfoDepth);
    lfoDepth.connect(swellGain.gain);

    const volGain = ctx.createGain();
    volGain.gain.value = prefs.cafeVol * 0.56;

    source.connect(bp);
    bp.connect(warmth);
    warmth.connect(swellGain);
    swellGain.connect(volGain);
    volGain.connect(master);

    source.start();
    lfo.start();

    cafeSourceRef.current = source;
    cafeLfoRef.current = lfo;
    cafeGainRef.current = volGain;

    let cancelled = false;
    const scheduleClink = () => {
      if (cancelled) return;
      playCafeClink(ctx, volGain);
      cafeTimerRef.current = window.setTimeout(scheduleClink, 3400 + Math.random() * 5200);
    };
    cafeTimerRef.current = window.setTimeout(scheduleClink, 1900);

    return () => {
      cancelled = true;
      if (cafeTimerRef.current) {
        window.clearTimeout(cafeTimerRef.current);
        cafeTimerRef.current = null;
      }
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // ignore
      }
      cafeSourceRef.current = null;
      cafeLfoRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.cafeOn]);

  useEffect(() => {
    if (cafeGainRef.current && audioCtxRef.current) {
      cafeGainRef.current.gain.setTargetAtTime(
        prefs.cafeVol * 0.56,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.cafeVol]);

  // 8. White / Brown Focus Noise (`רעש לבן`)
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.whiteNoiseOn) {
      if (whiteNoiseSourceRef.current) {
        try {
          whiteNoiseSourceRef.current.stop();
          whiteNoiseSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        whiteNoiseSourceRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'white', 5);
    source.loop = true;

    // Gentle velvety shelf so focus noise is smooth on headphones
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1850;
    lp.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.value = prefs.whiteNoiseVol * 0.36;

    source.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    source.start();

    whiteNoiseSourceRef.current = source;
    whiteNoiseGainRef.current = gain;

    return () => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      whiteNoiseSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.whiteNoiseOn]);

  useEffect(() => {
    if (whiteNoiseGainRef.current && audioCtxRef.current) {
      whiteNoiseGainRef.current.gain.setTargetAtTime(
        prefs.whiteNoiseVol * 0.36,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.whiteNoiseVol]);

  // 9. Quiet Night — Crickets & Soft Breeze (`לילה שקט`)
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.nightOn) {
      if (nightTimerRef.current) {
        window.clearTimeout(nightTimerRef.current);
        nightTimerRef.current = null;
      }
      if (nightSourceRef.current) {
        try {
          nightSourceRef.current.stop();
          nightSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        nightSourceRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'brown', 6);
    source.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.42;

    const volGain = ctx.createGain();
    volGain.gain.value = prefs.nightVol * 0.42;

    source.connect(lp);
    lp.connect(breezeGain);
    breezeGain.connect(volGain);
    volGain.connect(master);
    source.start();

    nightSourceRef.current = source;
    nightGainRef.current = volGain;

    let cancelled = false;
    const scheduleCricket = () => {
      if (cancelled) return;
      playNightCricketPhrase(ctx, volGain);
      nightTimerRef.current = window.setTimeout(scheduleCricket, 900 + Math.random() * 1900);
    };
    nightTimerRef.current = window.setTimeout(scheduleCricket, 600);

    return () => {
      cancelled = true;
      if (nightTimerRef.current) {
        window.clearTimeout(nightTimerRef.current);
        nightTimerRef.current = null;
      }
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      nightSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.nightOn]);

  useEffect(() => {
    if (nightGainRef.current && audioCtxRef.current) {
      nightGainRef.current.gain.setTargetAtTime(
        prefs.nightVol * 0.42,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.nightVol]);

  // 10. Train Ride — Soft Rhythmic Cabin Hum & Gentle Clacks (`נסיעה ברכבת`)
  useEffect(() => {
    if (!prefs.masterEnabled || !prefs.trainOn) {
      if (trainTimerRef.current) {
        window.clearTimeout(trainTimerRef.current);
        trainTimerRef.current = null;
      }
      if (trainSourceRef.current) {
        try {
          trainSourceRef.current.stop();
          trainSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        trainSourceRef.current = null;
      }
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    const source = ctx.createBufferSource();
    source.buffer = createLoopNoiseBuffer(ctx, 'brown', 5);
    source.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;

    const volGain = ctx.createGain();
    volGain.gain.value = prefs.trainVol * 0.48;

    source.connect(lp);
    lp.connect(volGain);
    volGain.connect(master);
    source.start();

    trainSourceRef.current = source;
    trainGainRef.current = volGain;

    let cancelled = false;
    const scheduleClack = () => {
      if (cancelled) return;
      playTrainRailClack(ctx, volGain);
      trainTimerRef.current = window.setTimeout(scheduleClack, 1380 + Math.random() * 240);
    };
    trainTimerRef.current = window.setTimeout(scheduleClack, 700);

    return () => {
      cancelled = true;
      if (trainTimerRef.current) {
        window.clearTimeout(trainTimerRef.current);
        trainTimerRef.current = null;
      }
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
      trainSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.masterEnabled, prefs.trainOn]);

  useEffect(() => {
    if (trainGainRef.current && audioCtxRef.current) {
      trainGainRef.current.gain.setTargetAtTime(
        prefs.trainVol * 0.48,
        audioCtxRef.current.currentTime,
        0.08,
      );
    }
  }, [prefs.trainVol]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      if (birdTimerRef.current) window.clearTimeout(birdTimerRef.current);
      if (frogTimerRef.current) window.clearTimeout(frogTimerRef.current);
      if (fireplaceTimerRef.current) window.clearTimeout(fireplaceTimerRef.current);
      if (cafeTimerRef.current) window.clearTimeout(cafeTimerRef.current);
      if (nightTimerRef.current) window.clearTimeout(nightTimerRef.current);
      if (trainTimerRef.current) window.clearTimeout(trainTimerRef.current);
      [
        waterfallSourceRef,
        rainforestSourceRef,
        oceanSourceRef,
        fireplaceSourceRef,
        cafeSourceRef,
        whiteNoiseSourceRef,
        nightSourceRef,
        trainSourceRef,
      ].forEach((ref) => {
        try {
          ref.current?.stop();
        } catch {
          // ignore
        }
      });
      [oceanLfoRef, cafeLfoRef].forEach((ref) => {
        try {
          ref.current?.stop();
        } catch {
          // ignore
        }
      });
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const updatePrefs = useCallback(
    (patch: Partial<AmbientPrefs>) => {
      ensureAudioGraph();
      setPrefs((prev) => {
        const turningChannelOn =
          patch.waterfallOn === true ||
          patch.birdsOn === true ||
          patch.rainforestOn === true ||
          patch.oceanOn === true ||
          patch.fireplaceOn === true ||
          patch.frogsOn === true ||
          patch.cafeOn === true ||
          patch.whiteNoiseOn === true ||
          patch.nightOn === true ||
          patch.trainOn === true;
        const next: AmbientPrefs = {
          ...prev,
          ...patch,
          masterEnabled:
            typeof patch.masterEnabled === 'boolean'
              ? patch.masterEnabled
              : turningChannelOn
                ? true
                : prev.masterEnabled,
        };
        savePrefs(next);
        return next;
      });
    },
    [ensureAudioGraph],
  );

  const toggleMaster = useCallback(() => {
    ensureAudioGraph();
    setPrefs((prev) => {
      const hasAny =
        prev.waterfallOn ||
        prev.birdsOn ||
        prev.rainforestOn ||
        prev.oceanOn ||
        prev.fireplaceOn ||
        prev.frogsOn ||
        prev.cafeOn ||
        prev.whiteNoiseOn ||
        prev.nightOn ||
        prev.trainOn;
      const nextEnabled = !prev.masterEnabled;
      const next: AmbientPrefs = {
        ...prev,
        masterEnabled: nextEnabled,
        ...(nextEnabled && !hasAny ? { waterfallOn: true, birdsOn: true } : {}),
      };
      savePrefs(next);
      return next;
    });
  }, [ensureAudioGraph]);

  const applyPreset = useCallback(
    (preset: SoundboardPresetId) => {
      ensureAudioGraph();
      const map: Record<SoundboardPresetId, Partial<AmbientPrefs>> = {
        focus: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          masterVol: 0.72,
          whiteNoiseOn: true,
          whiteNoiseVol: 0.45,
          cafeOn: true,
          cafeVol: 0.35,
          rainforestOn: true,
          rainforestVol: 0.22,
        },
        calm: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          masterVol: 0.74,
          oceanOn: true,
          oceanVol: 0.46,
          birdsOn: true,
          birdsVol: 0.4,
          waterfallOn: true,
          waterfallVol: 0.24,
        },
        night: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          masterVol: 0.68,
          nightOn: true,
          nightVol: 0.52,
          fireplaceOn: true,
          fireplaceVol: 0.42,
          rainforestOn: true,
          rainforestVol: 0.18,
        },
        jungle_default: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          waterfallOn: true,
          birdsOn: true,
        },
        full_jungle: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          waterfallOn: true,
          birdsOn: true,
          rainforestOn: true,
          frogsOn: true,
        },
        rain_fire: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          rainforestOn: true,
          fireplaceOn: true,
        },
        tropical_beach: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          birdsOn: true,
          oceanOn: true,
        },
        birds_only: {
          ...ALL_CHANNELS_OFF,
          masterEnabled: true,
          birdsOn: true,
        },
        silence: {
          masterEnabled: false,
        },
      };
      updatePrefs(map[preset]);
    },
    [ensureAudioGraph, updatePrefs],
  );

  const triggerSfx = useCallback(
    (kind: 'bird' | 'chime' | 'pop') => {
      const graph = ensureAudioGraph();
      if (!graph) return;
      const { ctx } = graph;
      const run = () => {
        const tempGain = ctx.createGain();
        tempGain.gain.value = 0.28;
        tempGain.connect(ctx.destination);
        if (kind === 'bird') {
          playRichBirdPhrase(ctx, tempGain, 1.15);
        } else if (kind === 'chime') {
          playBambooOrFrogPhrase(ctx, tempGain);
        } else {
          playFireplacePop(ctx, tempGain);
        }
        window.setTimeout(() => {
          try {
            tempGain.disconnect();
          } catch {
            // ignore
          }
        }, 1200);
      };
      if (ctx.state === 'suspended') {
        void ctx.resume().then(run).catch(() => {});
      } else {
        run();
      }
    },
    [ensureAudioGraph],
  );

  return {
    prefs,
    updatePrefs,
    toggleMaster,
    applyPreset,
    triggerSfx,
    anyActive,
    activeChannelCount,
    audioUnlocked,
    sleepTimerMinutes,
    sleepRemainingSec,
    setSleepTimerMinutes,
  };
}

/** Animated compact visual equalizer bars */
export function SoundBarsIndicator({
  active,
  className = '',
}: {
  active: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={`inline-flex items-end gap-[2px] h-3.5 ${className}`}>
      <span
        className={`w-[2.5px] rounded-full transition-all ${
          active ? 'bg-emerald-400 h-2.5 animate-pulse' : 'bg-slate-400/50 h-1'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full transition-all ${
          active ? 'bg-amber-300 h-3.5 animate-bounce' : 'bg-slate-400/50 h-1.5'
        }`}
        style={active ? { animationDuration: '0.85s' } : undefined}
      />
      <span
        className={`w-[2.5px] rounded-full transition-all ${
          active ? 'bg-emerald-300 h-2 animate-pulse' : 'bg-slate-400/50 h-1'
        }`}
        style={active ? { animationDelay: '0.2s' } : undefined}
      />
    </span>
  );
}

interface ChannelMeta {
  id: SoundboardChannelId;
  onKey: keyof AmbientPrefs;
  volKey: keyof AmbientPrefs;
  labelHe: string;
  subHe: string;
  icon: typeof Droplets;
}

const SOUNDBOARD_CHANNELS: readonly ChannelMeta[] = [
  {
    id: 'ocean',
    onKey: 'oceanOn',
    volKey: 'oceanVol',
    labelHe: 'גלי אוקיינוס',
    subHe: 'חוף שקט וגלים',
    icon: Waves,
  },
  {
    id: 'birds',
    onKey: 'birdsOn',
    volKey: 'birdsVol',
    labelHe: "ציפורי ג'ונגל",
    subHe: 'ציוצים חיים מגוונים',
    icon: Bird,
  },
  {
    id: 'fireplace',
    onKey: 'fireplaceOn',
    volKey: 'fireplaceVol',
    labelHe: 'מדורה חמימה',
    subHe: 'פיצפוצי עץ מרגיעים',
    icon: Flame,
  },
  {
    id: 'rainforest',
    onKey: 'rainforestOn',
    volKey: 'rainforestVol',
    labelHe: 'גשם רגוע',
    subHe: 'טיפות לריכוז ושלווה',
    icon: CloudRain,
  },
  {
    id: 'cafe',
    onKey: 'cafeOn',
    volKey: 'cafeVol',
    labelHe: 'בית קפה בתל אביב',
    subHe: 'המולה חמימה וכוסות',
    icon: Coffee,
  },
  {
    id: 'whiteNoise',
    onKey: 'whiteNoiseOn',
    volKey: 'whiteNoiseVol',
    labelHe: 'רעש לבן',
    subHe: 'מיסוך רך לפוקוס',
    icon: Radio,
  },
  {
    id: 'night',
    onKey: 'nightOn',
    volKey: 'nightVol',
    labelHe: 'לילה שקט',
    subHe: 'צרצרים ורוח לילית',
    icon: Moon,
  },
  {
    id: 'train',
    onKey: 'trainOn',
    volKey: 'trainVol',
    labelHe: 'נסיעה ברכבת',
    subHe: 'המהום קצבי ומנחם',
    icon: TrainFront,
  },
  {
    id: 'waterfall',
    onKey: 'waterfallOn',
    volKey: 'waterfallVol',
    labelHe: 'מפל טרופי',
    subHe: 'זרימת מים מרגיעה',
    icon: Droplets,
  },
  {
    id: 'frogs',
    onKey: 'frogsOn',
    volKey: 'frogsVol',
    labelHe: 'צפרדעים ובמבוק',
    subHe: 'לילה טרופי ופעמונים',
    icon: Trees,
  },
];

interface TopMoodPreset {
  id: 'focus' | 'calm' | 'night';
  labelHe: string;
  isActive: (p: AmbientPrefs) => boolean;
}

const TOP_MOOD_PRESETS: readonly TopMoodPreset[] = [
  {
    id: 'focus',
    labelHe: 'פוקוס',
    isActive: (p) => p.masterEnabled && p.whiteNoiseOn && p.cafeOn && !p.oceanOn && !p.nightOn,
  },
  {
    id: 'calm',
    labelHe: 'רגוע',
    isActive: (p) => p.masterEnabled && p.oceanOn && p.birdsOn && !p.whiteNoiseOn && !p.nightOn,
  },
  {
    id: 'night',
    labelHe: 'לילה',
    isActive: (p) => p.masterEnabled && p.nightOn && p.fireplaceOn && !p.birdsOn && !p.cafeOn,
  },
];

interface AmbientTileSpec {
  id: string;
  onKey: keyof AmbientPrefs;
  labelHe: string;
  subHe: string;
  icon: typeof Bird;
  extraOnKeys?: ReadonlyArray<keyof AmbientPrefs>;
}

const EIGHT_AMBIENT_TILES: readonly AmbientTileSpec[] = [
  {
    id: 'ocean',
    onKey: 'oceanOn',
    labelHe: 'גלי אוקיינוס',
    subHe: 'חוף שקט וגלים',
    icon: Waves,
  },
  {
    id: 'birds',
    onKey: 'birdsOn',
    labelHe: "ציפורי ג'ונגל",
    subHe: 'ציוצים ומפל עדין',
    icon: Bird,
    extraOnKeys: ['waterfallOn'],
  },
  {
    id: 'fireplace',
    onKey: 'fireplaceOn',
    labelHe: 'מדורה חמימה',
    subHe: 'פיצפוצי עץ',
    icon: Flame,
  },
  {
    id: 'rainforest',
    onKey: 'rainforestOn',
    labelHe: 'גשם רגוע',
    subHe: 'טיפות ושלווה',
    icon: CloudRain,
  },
  {
    id: 'cafe',
    onKey: 'cafeOn',
    labelHe: 'בית קפה בתל אביב',
    subHe: 'המולה חמימה',
    icon: Coffee,
  },
  {
    id: 'whiteNoise',
    onKey: 'whiteNoiseOn',
    labelHe: 'רעש לבן',
    subHe: 'מיסוך לפוקוס',
    icon: Radio,
  },
  {
    id: 'night',
    onKey: 'nightOn',
    labelHe: 'לילה שקט',
    subHe: 'צרצרים ורוח',
    icon: Moon,
  },
  {
    id: 'train',
    onKey: 'trainOn',
    labelHe: 'נסיעה ברכבת',
    subHe: 'המהום קצבי',
    icon: TrainFront,
  },
];

export function AmbientNatureInlineControls({
  prefs,
  updatePrefs,
  toggleMaster,
  applyPreset,
  triggerSfx,
  sleepTimerMinutes = 0,
  sleepRemainingSec = 0,
  onSelectSleepTimer,
}: {
  prefs: AmbientPrefs;
  updatePrefs: (patch: Partial<AmbientPrefs>) => void;
  toggleMaster?: () => void;
  applyPreset?: (preset: SoundboardPresetId) => void;
  triggerSfx?: (kind: 'bird' | 'chime' | 'pop') => void;
  sleepTimerMinutes?: SleepTimerOption;
  sleepRemainingSec?: number;
  onSelectSleepTimer?: (minutes: SleepTimerOption) => void;
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const anyActive =
    prefs.masterEnabled &&
    (prefs.waterfallOn ||
      prefs.birdsOn ||
      prefs.rainforestOn ||
      prefs.oceanOn ||
      prefs.fireplaceOn ||
      prefs.frogsOn ||
      prefs.cafeOn ||
      prefs.whiteNoiseOn ||
      prefs.nightOn ||
      prefs.trainOn);

  const handleMasterToggle = () => {
    if (toggleMaster) {
      toggleMaster();
      return;
    }
    if (!anyActive) {
      const anyChannel =
        prefs.waterfallOn ||
        prefs.birdsOn ||
        prefs.rainforestOn ||
        prefs.oceanOn ||
        prefs.fireplaceOn ||
        prefs.frogsOn ||
        prefs.cafeOn ||
        prefs.whiteNoiseOn ||
        prefs.nightOn ||
        prefs.trainOn;
      updatePrefs({
        masterEnabled: true,
        ...(anyChannel ? {} : { birdsOn: true, waterfallOn: true }),
      });
    } else {
      updatePrefs({ masterEnabled: false });
    }
  };

  const handleMoodPreset = (presetId: 'focus' | 'calm' | 'night') => {
    if (applyPreset) {
      applyPreset(presetId);
      return;
    }
    if (presetId === 'focus') {
      updatePrefs({
        ...ALL_CHANNELS_OFF,
        masterEnabled: true,
        whiteNoiseOn: true,
        whiteNoiseVol: 0.45,
        cafeOn: true,
        cafeVol: 0.35,
        rainforestOn: true,
        rainforestVol: 0.22,
      });
    } else if (presetId === 'calm') {
      updatePrefs({
        ...ALL_CHANNELS_OFF,
        masterEnabled: true,
        oceanOn: true,
        oceanVol: 0.46,
        birdsOn: true,
        birdsVol: 0.4,
        waterfallOn: true,
        waterfallVol: 0.24,
      });
    } else {
      updatePrefs({
        ...ALL_CHANNELS_OFF,
        masterEnabled: true,
        nightOn: true,
        nightVol: 0.52,
        fireplaceOn: true,
        fireplaceVol: 0.42,
        rainforestOn: true,
        rainforestVol: 0.18,
      });
    }
  };

  return (
    <div dir="rtl" className="space-y-2.5">
      {/* Top 3 One-Tap Mood Preset Chips (פוקוס / רגוע / לילה) */}
      <div className="flex items-center gap-1.5" role="group" aria-label="מצבי אווירה מהירים">
        {TOP_MOOD_PRESETS.map((preset) => {
          const active = preset.isActive(prefs);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleMoodPreset(preset.id)}
              aria-pressed={active}
              style={
                active
                  ? {
                      backgroundColor: 'var(--theme-accent)',
                      borderColor: 'var(--theme-accent)',
                      color: '#ffffff',
                    }
                  : undefined
              }
              className={`flex-1 h-8 rounded-full border text-xs font-bold transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                active
                  ? 'shadow-xs'
                  : 'bg-neutral-100 dark:bg-white/[0.06] border-neutral-200/80 dark:border-white/10 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-white/10'
              }`}
            >
              {preset.labelHe}
            </button>
          );
        })}
      </div>

      {/* Single Master Play/Pause + Volume Control */}
      <div className="flex items-center gap-2.5 rounded-2xl bg-neutral-100/90 dark:bg-white/[0.06] border border-neutral-200/70 dark:border-white/10 p-2.5">
        <button
          type="button"
          onClick={handleMasterToggle}
          aria-pressed={anyActive}
          aria-label={anyActive ? 'השהה צלילי אווירה' : 'הפעל צלילי אווירה'}
          className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
            anyActive
              ? 'theme-accent-btn shadow-xs'
              : 'bg-white dark:bg-white/10 text-neutral-700 dark:text-neutral-200 border border-neutral-200/80 dark:border-white/15 hover:bg-neutral-50'
          }`}
        >
          {anyActive ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-neutral-900 dark:text-white truncate inline-flex items-center gap-1.5">
              {anyActive ? (
                <Volume2 className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              )}
              <span>{anyActive ? 'פסקול רקע פעיל' : 'הסאונד מושהה'}</span>
            </span>
            <span className="font-mono tabular-nums font-semibold text-neutral-600 dark:text-neutral-300 shrink-0">
              {Math.round(prefs.masterVol * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={prefs.masterVol}
            onChange={(e) =>
              updatePrefs({ masterVol: Number(e.target.value), masterEnabled: true })
            }
            aria-label="עוצמה כללית של צלילי אווירה"
            style={{ accentColor: 'var(--theme-accent)' }}
            className="w-full h-1.5 cursor-pointer"
          />
        </div>
      </div>

      {/* 8 Compact Synthesized Ambient Sound Tiles (multi-layer toggleable) */}
      <div className="grid grid-cols-2 gap-1.5">
        {EIGHT_AMBIENT_TILES.map((tile) => {
          const Icon = tile.icon;
          const active = Boolean(prefs[tile.onKey]) && prefs.masterEnabled;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                const currentlyOn = Boolean(prefs[tile.onKey]) && prefs.masterEnabled;
                const patch: Partial<AmbientPrefs> = {
                  [tile.onKey]: !currentlyOn,
                  masterEnabled: true,
                };
                if (tile.extraOnKeys) {
                  tile.extraOnKeys.forEach((extraKey) => {
                    (patch as Record<string, boolean>)[extraKey] = !currentlyOn;
                  });
                }
                updatePrefs(patch);
              }}
              aria-pressed={active}
              style={
                active
                  ? {
                      borderColor: 'var(--theme-accent)',
                      backgroundColor: 'var(--theme-accent-soft)',
                    }
                  : undefined
              }
              className={`rounded-xl px-2.5 py-2 text-start border transition-colors duration-150 active:scale-[0.98] cursor-pointer flex items-center gap-2 min-w-0 ${
                active
                  ? ''
                  : 'bg-neutral-50 dark:bg-white/[0.04] border-neutral-200/70 dark:border-white/10 hover:bg-neutral-100/80 dark:hover:bg-white/[0.08]'
              }`}
            >
              <span
                style={
                  active
                    ? { backgroundColor: 'var(--theme-accent)', color: '#ffffff' }
                    : undefined
                }
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
                  active
                    ? ''
                    : 'bg-white dark:bg-white/10 text-neutral-600 dark:text-neutral-300 border border-neutral-200/60 dark:border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] font-bold leading-tight text-neutral-900 dark:text-white truncate">
                  {tile.labelHe}
                </div>
                <div className="text-[10px] leading-tight text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {active ? 'פועל' : tile.subHe}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Sleep Timer Segmented Pill */}
      {onSelectSleepTimer && (
        <div className="rounded-xl bg-neutral-100/90 dark:bg-white/[0.05] border border-neutral-200/70 dark:border-white/10 px-2.5 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-neutral-700 dark:text-neutral-200">
              <Timer className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
              <span>טיימר שינה</span>
            </span>
            {sleepTimerMinutes > 0 && sleepRemainingSec > 0 ? (
              <span className="font-mono tabular-nums text-[10.5px] font-bold text-[var(--theme-accent-text)]">
                נותרו {formatCountdown(sleepRemainingSec)}
              </span>
            ) : (
              <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400">
                כיבוי אוטומטי
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-white/80 dark:bg-black/25 p-0.5 border border-neutral-200/60 dark:border-white/10">
            {SLEEP_TIMER_OPTIONS.map((opt) => {
              const selected = sleepTimerMinutes === opt.minutes;
              return (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => onSelectSleepTimer(opt.minutes)}
                  aria-pressed={selected}
                  style={
                    selected
                      ? { backgroundColor: 'var(--theme-accent)', color: '#ffffff' }
                      : undefined
                  }
                  className={`h-6 rounded-md text-[10.5px] font-bold transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                    selected
                      ? 'shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10'
                  }`}
                >
                  {opt.labelHe}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle Collapsible Advanced Mixer Toggle */}
      <div className="pt-1 border-t border-neutral-200/70 dark:border-white/10">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          aria-expanded={advancedOpen}
          className="w-full h-8 px-2 rounded-xl text-[11.5px] font-bold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] flex items-center justify-between transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
            <span>מיקסר עוצמות מתקדם</span>
          </span>
          {advancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {advancedOpen && (
          <div className="mt-2 space-y-1.5 max-h-[200px] overflow-y-auto pe-0.5">
            {SOUNDBOARD_CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const isOn = Boolean(prefs[ch.onKey]) && prefs.masterEnabled;
              const vol = Number(prefs[ch.volKey]);
              return (
                <div
                  key={ch.id}
                  className="rounded-xl px-2.5 py-2 bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200/70 dark:border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updatePrefs({
                          [ch.onKey]: !prefs[ch.onKey],
                          masterEnabled: true,
                        } as Partial<AmbientPrefs>)
                      }
                      className="flex items-center gap-2 min-w-0 text-start cursor-pointer"
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isOn ? 'text-[var(--theme-accent)]' : 'text-neutral-400'
                        }`}
                      />
                      <span className="text-[11.5px] font-bold text-neutral-800 dark:text-neutral-100 truncate">
                        {ch.labelHe}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePrefs({
                          [ch.onKey]: !prefs[ch.onKey],
                          masterEnabled: true,
                        } as Partial<AmbientPrefs>)
                      }
                      aria-pressed={isOn}
                      style={
                        isOn
                          ? { backgroundColor: 'var(--theme-accent)', color: '#ffffff' }
                          : undefined
                      }
                      className={`h-6 px-2 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                        isOn
                          ? ''
                          : 'bg-neutral-200/80 dark:bg-white/10 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {isOn ? 'פעיל' : 'כבוי'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={vol}
                      onChange={(e) =>
                        updatePrefs({
                          [ch.volKey]: Number(e.target.value),
                          [ch.onKey]: true,
                          masterEnabled: true,
                        } as Partial<AmbientPrefs>)
                      }
                      aria-label={`עוצמת ${ch.labelHe}`}
                      style={{ accentColor: 'var(--theme-accent)' }}
                      className="flex-1 h-1.5 cursor-pointer"
                    />
                    <span className="font-mono tabular-nums text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 w-7 text-end">
                      {Math.round(vol * 100)}%
                    </span>
                  </div>
                </div>
              );
            })}

            {triggerSfx && (
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => triggerSfx('bird')}
                  className="flex-1 h-7.5 px-2 rounded-lg bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[var(--theme-accent)]" />
                  <span>ציוץ 🦜</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSfx('chime')}
                  className="flex-1 h-7.5 px-2 rounded-lg bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <span>פעמון במבוק 🎋</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Standalone Popover wrapper (kept for any sub-views referencing AmbientNaturePopover directly).
 */
export function AmbientNaturePopover() {
  const [open, setOpen] = useState(false);
  const {
    prefs,
    updatePrefs,
    toggleMaster,
    applyPreset,
    triggerSfx,
    anyActive,
    sleepTimerMinutes,
    sleepRemainingSec,
    setSleepTimerMinutes,
  } = useAmbientNatureAudio();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ bottom: number; left: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clampedLeft = Math.max(12, Math.min(window.innerWidth - 368, rect.left));
      const bottom = Math.max(66, window.innerHeight - rect.top + 10);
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
        aria-label="קולות וציפורים"
        title="קולות טבע ואווירה"
        className={`portal-nav-tab h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
          anyActive
            ? 'portal-nav-tab-active font-bold'
            : open
              ? 'portal-nav-tab-active font-bold'
              : 'text-slate-700 dark:text-slate-200'
        }`}
      >
        <SoundBarsIndicator active={anyActive} />
        <span>קולות וציפורים</span>
      </button>

      {open &&
        popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            role="dialog"
            aria-label="קולות וציפורים"
            style={{ bottom: `${popoverPos.bottom}px`, left: `${popoverPos.left}px` }}
            className="fixed z-[140] w-[356px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-96px)] flex flex-col rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.22)] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-200/70 dark:border-white/10 shrink-0">
              <div className="text-[13px] font-bold text-neutral-900 dark:text-white inline-flex items-center gap-1.5">
                <Waves className="w-4 h-4 text-[var(--theme-accent)]" />
                <span>קולות וציפורים</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגור קולות וציפורים"
                className="w-7 h-7 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto">
              <AmbientNatureInlineControls
                prefs={prefs}
                updatePrefs={updatePrefs}
                toggleMaster={toggleMaster}
                applyPreset={applyPreset}
                triggerSfx={triggerSfx}
                sleepTimerMinutes={sleepTimerMinutes}
                sleepRemainingSec={sleepRemainingSec}
                onSelectSleepTimer={setSleepTimerMinutes}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
