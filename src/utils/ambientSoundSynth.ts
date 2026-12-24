/**
 * Reliable, zero-CORS Web Audio API ambient soundscape synthesizer
 * for cozy reading & writing atmospheres (e.g., Grand Library Literature hub).
 *
 * Strictly coordinates with the single-slot media player via a lightweight event bus
 * and exposes live play/pause, preset switch, mute, and volume control.
 */

export type LibraryAmbientPresetId = 'fireplace_rain' | 'library_rain';

export interface LibraryAmbientPreset {
  id: LibraryAmbientPresetId;
  labelHe: string;
  subtitleHe: string;
  emoji: string;
}

export const LIBRARY_AMBIENT_PRESETS: readonly LibraryAmbientPreset[] = [
  {
    id: 'fireplace_rain',
    labelHe: 'אח בוערת וגשם קל',
    subtitleHe: 'קולות גשם רגועים ופיצפוצי אח חמימה',
    emoji: '🔥',
  },
  {
    id: 'library_rain',
    labelHe: 'גשם על חלון הספרייה',
    subtitleHe: 'גשם עדין ושקט לקריאה וכתיבה',
    emoji: '🌧️',
  },
] as const;

export function getAmbientPresetById(id: LibraryAmbientPresetId): LibraryAmbientPreset {
  return LIBRARY_AMBIENT_PRESETS.find((p) => p.id === id) || LIBRARY_AMBIENT_PRESETS[0];
}

// ── Event bus so 1-tap contextual pills can trigger single-slot playback inside ContextMediaDock ──

type AmbientPlaybackListener = (presetId: LibraryAmbientPresetId) => void;
const ambientPlaybackListeners = new Set<AmbientPlaybackListener>();

export function requestAmbientPresetPlayback(presetId: LibraryAmbientPresetId = 'fireplace_rain'): void {
  ambientPlaybackListeners.forEach((listener) => {
    try {
      listener(presetId);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeAmbientPresetPlayback(listener: AmbientPlaybackListener): () => void {
  ambientPlaybackListeners.add(listener);
  return () => {
    ambientPlaybackListeners.delete(listener);
  };
}

// ── Web Audio API Engine ──

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private hearthSource: AudioBufferSourceNode | null = null;
  private crackleTimer: number | null = null;
  private playing = false;
  private preset: LibraryAmbientPresetId = 'fireplace_rain';
  private volume = 0.55;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // ignore autoplay resume failure
      });
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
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
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
      // Smooth 40ms loop crossfade so loop seam is completely inaudible
      const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.04), Math.floor(length / 4));
      for (let i = 0; i < fadeSamples; i += 1) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }
    return buffer;
  }

  private createBrownNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.2));
      }
      const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.05), Math.floor(length / 4));
      for (let i = 0; i < fadeSamples; i += 1) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }
    return buffer;
  }

  private triggerFireplaceCrackle(): void {
    if (!this.playing || !this.ctx || !this.masterGain || this.preset !== 'fireplace_rain') return;
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const dur = 0.018 + Math.random() * 0.028;
    const samples = Math.max(64, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < samples; i += 1) {
      const env = Math.pow(1 - i / samples, 2.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100 + Math.random() * 2100;
    bp.Q.value = 1.4 + Math.random() * 1.8;

    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.05 + Math.random() * 0.09, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(popGain);
    popGain.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  private scheduleNextCrackle(): void {
    if (!this.playing || this.preset !== 'fireplace_rain') return;
    const delayMs = 260 + Math.random() * 980;
    this.crackleTimer = window.setTimeout(() => {
      this.triggerFireplaceCrackle();
      if (Math.random() < 0.35) {
        window.setTimeout(() => this.triggerFireplaceCrackle(), 45 + Math.random() * 110);
      }
      this.scheduleNextCrackle();
    }, delayMs);
  }

  private tearDownNodes(): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    try {
      this.rainSource?.stop();
      this.rainSource?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.hearthSource?.stop();
      this.hearthSource?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.masterGain?.disconnect();
    } catch {
      // ignore
    }
    this.rainSource = null;
    this.hearthSource = null;
    this.masterGain = null;
  }

  private effectiveGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.volume)) * 0.65;
  }

  public start(preset: LibraryAmbientPresetId, volume?: number, muted?: boolean): boolean {
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
    if (typeof muted === 'boolean') this.muted = muted;
    this.preset = preset;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.tearDownNodes();

    const master = ctx.createGain();
    const now = ctx.currentTime;
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.effectiveGain()), now + 0.65);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Layer 1: Gentle filtered pink noise rain bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.createPinkNoiseBuffer(ctx, 6);
    rainSrc.loop = true;

    const rainHighpass = ctx.createBiquadFilter();
    rainHighpass.type = 'highpass';
    rainHighpass.frequency.value = preset === 'library_rain' ? 320 : 420;

    const rainLowpass = ctx.createBiquadFilter();
    rainLowpass.type = 'lowpass';
    rainLowpass.frequency.value = preset === 'library_rain' ? 2100 : 1650;

    const rainGain = ctx.createGain();
    rainGain.gain.value = preset === 'library_rain' ? 0.56 : 0.34;

    rainSrc.connect(rainHighpass);
    rainHighpass.connect(rainLowpass);
    rainLowpass.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
    this.rainSource = rainSrc;

    // Layer 2: Soft window rumble (both presets) or cozy warm fireplace hearth + crackles
    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = this.createBrownNoiseBuffer(ctx, 5);
    hearthSrc.loop = true;

    const hearthLowpass = ctx.createBiquadFilter();
    hearthLowpass.type = 'lowpass';
    hearthLowpass.frequency.value = preset === 'fireplace_rain' ? 145 : 190;

    const hearthGain = ctx.createGain();
    hearthGain.gain.value = preset === 'fireplace_rain' ? 0.52 : 0.22;

    hearthSrc.connect(hearthLowpass);
    hearthLowpass.connect(hearthGain);
    hearthGain.connect(master);
    hearthSrc.start();
    this.hearthSource = hearthSrc;

    this.playing = true;
    if (preset === 'fireplace_rain') {
      this.scheduleNextCrackle();
    }
    return true;
  }

  public stop(): void {
    this.playing = false;
    this.tearDownNodes();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.effectiveGain(), this.ctx.currentTime, 0.08);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.effectiveGain(), this.ctx.currentTime, 0.06);
    }
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getPreset(): LibraryAmbientPresetId {
    return this.preset;
  }
}

export const ambientSoundSynth = new AmbientSoundEngine();
