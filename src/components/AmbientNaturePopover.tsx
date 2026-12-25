import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bird,
  CloudRain,
  Droplets,
  Flame,
  Power,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'chatfxp-ambient-soundboard-v2';

export type SoundboardChannelId =
  | 'waterfall'
  | 'birds'
  | 'rainforest'
  | 'ocean'
  | 'fireplace'
  | 'frogs';

export type SoundboardPresetId =
  | 'jungle_default'
  | 'full_jungle'
  | 'rain_fire'
  | 'tropical_beach'
  | 'birds_only'
  | 'silence';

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
}

const DEFAULT_PREFS: AmbientPrefs = {
  masterEnabled: true,
  masterVol: 0.72,
  waterfallOn: true,
  waterfallVol: 0.42,
  birdsOn: true,
  birdsVol: 0.48,
  rainforestOn: false,
  rainforestVol: 0.36,
  oceanOn: false,
  oceanVol: 0.4,
  fireplaceOn: false,
  fireplaceVol: 0.45,
  frogsOn: false,
  frogsVol: 0.34,
};

function clamp01(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.min(1, val))
    : fallback;
}

function loadPrefs(): AmbientPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<AmbientPrefs>;
    return {
      masterEnabled: typeof p.masterEnabled === 'boolean' ? p.masterEnabled : DEFAULT_PREFS.masterEnabled,
      masterVol: clamp01(p.masterVol, DEFAULT_PREFS.masterVol),
      waterfallOn: typeof p.waterfallOn === 'boolean' ? p.waterfallOn : DEFAULT_PREFS.waterfallOn,
      waterfallVol: clamp01(p.waterfallVol, DEFAULT_PREFS.waterfallVol),
      birdsOn: typeof p.birdsOn === 'boolean' ? p.birdsOn : DEFAULT_PREFS.birdsOn,
      birdsVol: clamp01(p.birdsVol, DEFAULT_PREFS.birdsVol),
      rainforestOn: typeof p.rainforestOn === 'boolean' ? p.rainforestOn : DEFAULT_PREFS.rainforestOn,
      rainforestVol: clamp01(p.rainforestVol, DEFAULT_PREFS.rainforestVol),
      oceanOn: typeof p.oceanOn === 'boolean' ? p.oceanOn : DEFAULT_PREFS.oceanOn,
      oceanVol: clamp01(p.oceanVol, DEFAULT_PREFS.oceanVol),
      fireplaceOn: typeof p.fireplaceOn === 'boolean' ? p.fireplaceOn : DEFAULT_PREFS.fireplaceOn,
      fireplaceVol: clamp01(p.fireplaceVol, DEFAULT_PREFS.fireplaceVol),
      frogsOn: typeof p.frogsOn === 'boolean' ? p.frogsOn : DEFAULT_PREFS.frogsOn,
      frogsVol: clamp01(p.frogsVol, DEFAULT_PREFS.frogsVol),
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

function createLoopNoiseBuffer(ctx: AudioContext, kind: 'brown' | 'pink', seconds = 5): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    if (kind === 'brown') {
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
    // Tropical emerald songbird trill (2-3 bright chirps)
    const notes = 2 + Math.floor(Math.random() * 2);
    const baseFreq = 2150 + Math.random() * 1150;
    for (let i = 0; i < notes; i += 1) {
      const start = now + i * 0.145;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.2 + Math.random() * 0.16), start + 0.065);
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
    // Melodic canopy flute call (rising whistle + soft echo)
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
    // Quick double-peep sunbird chirp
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
    // Soft tropical tree frog double call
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
    // Warm pentatonic bamboo chime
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

export function useAmbientNatureAudio() {
  const [prefs, setPrefs] = useState<AmbientPrefs>(loadPrefs);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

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
    prefs.frogsOn;

  const activeChannelCount = [
    prefs.waterfallOn,
    prefs.birdsOn,
    prefs.rainforestOn,
    prefs.oceanOn,
    prefs.fireplaceOn,
    prefs.frogsOn,
  ].filter(Boolean).length;

  const anyActive = prefs.masterEnabled && anyChannelEnabled;

  // Seamless one-time browser gesture unlock so always-on sounds start effortlessly on first interaction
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
    // Attempt immediate unlock first (works if user already interacted or browser allows)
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

  // 3. Rainforest Rain Channel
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

  // 4. Ocean Waves Channel (with slow rhythmic surf LFO)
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
    lfo.frequency.value = 0.12; // ~8s calm ocean wave cycle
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

  // 5. Warm Fireplace Channel (hearth rumble + wood crackles)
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

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      if (birdTimerRef.current) window.clearTimeout(birdTimerRef.current);
      if (frogTimerRef.current) window.clearTimeout(frogTimerRef.current);
      if (fireplaceTimerRef.current) window.clearTimeout(fireplaceTimerRef.current);
      [waterfallSourceRef, rainforestSourceRef, oceanSourceRef, fireplaceSourceRef].forEach((ref) => {
        try {
          ref.current?.stop();
        } catch {
          // ignore
        }
      });
      try {
        oceanLfoRef.current?.stop();
      } catch {
        // ignore
      }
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
          patch.frogsOn === true;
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
        prev.frogsOn;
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
        jungle_default: {
          masterEnabled: true,
          waterfallOn: true,
          birdsOn: true,
          rainforestOn: false,
          oceanOn: false,
          fireplaceOn: false,
          frogsOn: false,
        },
        full_jungle: {
          masterEnabled: true,
          waterfallOn: true,
          birdsOn: true,
          rainforestOn: true,
          oceanOn: false,
          fireplaceOn: false,
          frogsOn: true,
        },
        rain_fire: {
          masterEnabled: true,
          waterfallOn: false,
          birdsOn: false,
          rainforestOn: true,
          oceanOn: false,
          fireplaceOn: true,
          frogsOn: false,
        },
        tropical_beach: {
          masterEnabled: true,
          waterfallOn: false,
          birdsOn: true,
          rainforestOn: false,
          oceanOn: true,
          fireplaceOn: false,
          frogsOn: false,
        },
        birds_only: {
          masterEnabled: true,
          waterfallOn: false,
          birdsOn: true,
          rainforestOn: false,
          oceanOn: false,
          fireplaceOn: false,
          frogsOn: false,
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
  };
}

/** Animated compact visual equalizer bars */
export function SoundBarsIndicator({ active, className = '' }: { active: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-[2px] h-3.5 ${className}`}
    >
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
  accentClass: string;
  barColor: string;
  icon: typeof Droplets;
}

const SOUNDBOARD_CHANNELS: readonly ChannelMeta[] = [
  {
    id: 'waterfall',
    onKey: 'waterfallOn',
    volKey: 'waterfallVol',
    labelHe: 'מפל טרופי',
    subHe: 'זרימת מים מרגיעה',
    accentClass: 'accent-sky-400',
    barColor: 'bg-sky-400',
    icon: Droplets,
  },
  {
    id: 'birds',
    onKey: 'birdsOn',
    volKey: 'birdsVol',
    labelHe: 'ציפורי ג׳ונגל',
    subHe: 'ציוצים חיים מגוונים',
    accentClass: 'accent-emerald-400',
    barColor: 'bg-emerald-400',
    icon: Bird,
  },
  {
    id: 'rainforest',
    onKey: 'rainforestOn',
    volKey: 'rainforestVol',
    labelHe: 'גשם ביער',
    subHe: 'טיפות על עלי צמרת',
    accentClass: 'accent-teal-400',
    barColor: 'bg-teal-400',
    icon: CloudRain,
  },
  {
    id: 'ocean',
    onKey: 'oceanOn',
    volKey: 'oceanVol',
    labelHe: 'גלי אוקיינוס',
    subHe: 'גלים מתנפצים לאט',
    accentClass: 'accent-cyan-400',
    barColor: 'bg-cyan-400',
    icon: Waves,
  },
  {
    id: 'fireplace',
    onKey: 'fireplaceOn',
    volKey: 'fireplaceVol',
    labelHe: 'מדורה ואח',
    subHe: 'פיצפוצי עץ חמימים',
    accentClass: 'accent-amber-400',
    barColor: 'bg-amber-400',
    icon: Flame,
  },
  {
    id: 'frogs',
    onKey: 'frogsOn',
    volKey: 'frogsVol',
    labelHe: 'צפרדעים ובמבוק',
    subHe: 'לילה טרופי ופעמונים',
    accentClass: 'accent-lime-400',
    barColor: 'bg-lime-400',
    icon: Trees,
  },
];

const SCENE_PRESETS: ReadonlyArray<{ id: SoundboardPresetId; labelHe: string; emoji: string }> = [
  { id: 'jungle_default', labelHe: 'מפלים וציפורים', emoji: '🦜' },
  { id: 'full_jungle', labelHe: 'ג׳ונגל מלא', emoji: '🌴' },
  { id: 'rain_fire', labelHe: 'גשם ומדורה', emoji: '🔥' },
  { id: 'tropical_beach', labelHe: 'חוף וציפורים', emoji: '🌊' },
  { id: 'birds_only', labelHe: 'ציפורים בלבד', emoji: '🐦' },
];

export function AmbientNatureInlineControls({
  prefs,
  updatePrefs,
  toggleMaster,
  applyPreset,
  triggerSfx,
}: {
  prefs: AmbientPrefs;
  updatePrefs: (patch: Partial<AmbientPrefs>) => void;
  toggleMaster?: () => void;
  applyPreset?: (preset: SoundboardPresetId) => void;
  triggerSfx?: (kind: 'bird' | 'chime' | 'pop') => void;
}) {
  const anyActive =
    prefs.masterEnabled &&
    (prefs.waterfallOn ||
      prefs.birdsOn ||
      prefs.rainforestOn ||
      prefs.oceanOn ||
      prefs.fireplaceOn ||
      prefs.frogsOn);

  return (
    <div className="space-y-3 pt-1">
      {/* Master Power + Master Volume Bar */}
      <div className="rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-emerald-300/15 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SoundBarsIndicator active={anyActive} />
            <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {anyActive ? 'פסקול טבע וציפורים פעיל' : 'הסאונד מושתק כרגע'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              toggleMaster
                ? toggleMaster()
                : updatePrefs({ masterEnabled: !prefs.masterEnabled })
            }
            aria-pressed={anyActive}
            className={`h-7 px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              anyActive
                ? 'bg-emerald-500 hover:bg-emerald-400 text-[#051a12] shadow-sm'
                : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/35'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{anyActive ? 'פועל' : 'הפעל'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          {anyActive ? (
            <Volume2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
          <span className="font-bold shrink-0">עוצמה כללית</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={prefs.masterVol}
            onChange={(e) => updatePrefs({ masterVol: Number(e.target.value), masterEnabled: true })}
            aria-label="עוצמה כללית של לוח הסאונד"
            className="flex-1 h-1.5 accent-emerald-500 cursor-pointer"
          />
          <span className="font-mono tabular-nums font-bold w-9 text-left">
            {Math.round(prefs.masterVol * 100)}%
          </span>
        </div>
      </div>

      {/* Quick Scene Presets */}
      {applyPreset && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {SCENE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="h-7 px-2.5 rounded-lg bg-white/80 dark:bg-[#0e261d] hover:bg-emerald-500/15 border border-black/10 dark:border-emerald-300/20 text-[11px] font-bold text-slate-800 dark:text-emerald-100 inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>{preset.emoji}</span>
              <span>{preset.labelHe}</span>
            </button>
          ))}
        </div>
      )}

      {/* Full 6-Channel Interactive Soundboard Deck */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {SOUNDBOARD_CHANNELS.map((ch) => {
          const Icon = ch.icon;
          const isOn = Boolean(prefs[ch.onKey]) && prefs.masterEnabled;
          const vol = Number(prefs[ch.volKey]);
          const activeBars = isOn ? Math.max(1, Math.round(vol * 6)) : 0;

          return (
            <div
              key={ch.id}
              className={`rounded-xl p-2.5 border transition-all space-y-2 ${
                isOn
                  ? 'bg-emerald-500/[0.09] dark:bg-emerald-500/[0.12] border-emerald-500/40 shadow-xs'
                  : 'bg-white/60 dark:bg-[#0b1f18]/75 border-black/10 dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ [ch.onKey]: !prefs[ch.onKey] } as Partial<AmbientPrefs>)
                  }
                  className="flex items-center gap-2 min-w-0 text-right cursor-pointer"
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isOn
                        ? 'bg-emerald-500/25 text-emerald-700 dark:text-emerald-200'
                        : 'bg-black/[0.06] dark:bg-white/[0.07] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate leading-tight">
                      {ch.labelHe}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {ch.subHe}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ [ch.onKey]: !prefs[ch.onKey] } as Partial<AmbientPrefs>)
                  }
                  aria-pressed={isOn}
                  className={`h-6.5 px-2.5 rounded-lg text-[10.5px] font-extrabold transition-colors shrink-0 cursor-pointer ${
                    isOn
                      ? 'bg-emerald-500 text-[#051a12]'
                      : 'bg-slate-200/80 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isOn ? 'פעיל' : 'כבוי'}
                </button>
              </div>

              {/* Visual Level-Meter Bar + Tactile Slider */}
              <div className="flex items-center gap-2">
                <div className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                  {[1, 2, 3, 4, 5, 6].map((seg) => (
                    <span
                      key={seg}
                      style={{ height: `${4 + seg * 1.4}px` }}
                      className={`w-[3px] rounded-full transition-colors ${
                        seg <= activeBars ? ch.barColor : 'bg-slate-300/50 dark:bg-white/10'
                      }`}
                    />
                  ))}
                </div>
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
                  className={`flex-1 h-1.5 cursor-pointer ${ch.accentClass}`}
                />
                <span className="font-mono tabular-nums text-[10px] font-bold text-slate-600 dark:text-slate-300 w-7 text-left">
                  {Math.round(vol * 100)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fun Instant SFX + One-Click Silence Row */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-black/10 dark:border-emerald-300/15">
        {triggerSfx && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => triggerSfx('bird')}
              className="h-7.5 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>ציוץ עכשיו 🦜</span>
            </button>
            <button
              type="button"
              onClick={() => triggerSfx('chime')}
              className="h-7.5 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>פעמון במבוק 🎋</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => updatePrefs({ masterEnabled: false })}
          className="h-7.5 px-3 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer mr-auto"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>השתק הכל</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Standalone Popover wrapper (kept for any sub-views referencing AmbientNaturePopover directly).
 */
export function AmbientNaturePopover() {
  const [open, setOpen] = useState(false);
  const { prefs, updatePrefs, toggleMaster, applyPreset, triggerSfx, anyActive } =
    useAmbientNatureAudio();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ bottom: number; left: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clampedLeft = Math.max(12, Math.min(window.innerWidth - 440, rect.left));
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
        aria-label="לוח סאונד וציפורים"
        title="לוח סאונד וטבע — מפל, ציפורים ואפקטים"
        className={`portal-nav-tab h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
          anyActive
            ? 'bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300 font-bold'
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
            aria-label="לוח סאונד וטבע מלא"
            style={{ bottom: `${popoverPos.bottom}px`, left: `${popoverPos.left}px` }}
            className="fixed z-[80] w-[420px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#f4f8f2]/[0.98] dark:bg-[#081c15]/[0.98] backdrop-blur-xl border border-[#c3dac0] dark:border-emerald-700/45 shadow-2xl p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#e5ebe3] dark:border-[#1c352c]">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Waves className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300" />
                <span>לוח סאונד וטבע מלא</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגור לוח סאונד"
                className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132922] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <AmbientNatureInlineControls
              prefs={prefs}
              updatePrefs={updatePrefs}
              toggleMaster={toggleMaster}
              applyPreset={applyPreset}
              triggerSfx={triggerSfx}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
