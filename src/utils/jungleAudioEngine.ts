/**
 * Zero-dependency Web Audio procedural Tropical Jungle Soundscape.
 * Generates soft canopy breeze/rain (filtered pink noise), subtle distant tropical bird chirps,
 * and gentle dusk cricket shimmer. Starts strictly on explicit user gesture.
 */

class JungleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private chirpTimer: number | null = null;
  private cricketTimer: number | null = null;
  private playing = false;
  private volume = 0.22;

  public isPlaying(): boolean {
    return this.playing;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number): void {
    const clamped = Math.max(0.05, Math.min(0.85, v));
    this.volume = clamped;
    if (this.ctx && this.masterGain && this.playing) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.12);
    }
  }

  public start(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.playing) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(this.volume, ctx.currentTime + 1.1);
      master.connect(ctx.destination);
      this.masterGain = master;

      // 1. Soft tropical canopy breeze & light rain (4-second looping pink noise)
      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.032;
        b6 = white * 0.115926;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 620;
      bandpass.Q.value = 0.55;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1450;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.55;

      noise.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(rainGain);
      rainGain.connect(master);
      noise.start();
      this.noiseSource = noise;

      // 2. Gentle periodic tropical bird chirps (distant, non-intrusive)
      const scheduleBirdChirp = () => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        this.playBirdPhrase(this.ctx, this.masterGain);
        const nextMs = 3400 + Math.random() * 5600;
        this.chirpTimer = window.setTimeout(scheduleBirdChirp, nextMs);
      };
      this.chirpTimer = window.setTimeout(scheduleBirdChirp, 1400);

      // 3. Soft warm evening cricket shimmer
      const scheduleCricket = () => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        this.playSoftCricket(this.ctx, this.masterGain);
        const nextMs = 5200 + Math.random() * 6800;
        this.cricketTimer = window.setTimeout(scheduleCricket, nextMs);
      };
      this.cricketTimer = window.setTimeout(scheduleCricket, 3200);

      // 4. Distant tropical tree-frog & bamboo breeze chime
      const scheduleFrog = () => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        if (Math.random() < 0.68) {
          this.playTreeFrogPhrase(this.ctx, this.masterGain);
        } else {
          this.playSoftBambooChime(this.ctx, this.masterGain);
        }
        const nextMs = 6400 + Math.random() * 8200;
        this.frogTimer = window.setTimeout(scheduleFrog, nextMs);
      };
      this.frogTimer = window.setTimeout(scheduleFrog, 4600);

      this.playing = true;
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  private frogTimer: number | null = null;

  private playBirdPhrase(ctx: AudioContext, dest: GainNode): void {
    const now = ctx.currentTime;
    const notes = [1850, 2240, 2560, 2120, 2780];
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const start = now + i * 0.16;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const baseFreq = notes[Math.floor(Math.random() * notes.length)];
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.12 + Math.random() * 0.14), start + 0.06);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, start + 0.13);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.045, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

      osc.connect(g);
      g.connect(dest);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  private playSoftCricket(ctx: AudioContext, dest: GainNode): void {
    const now = ctx.currentTime;
    const pulses = 3;
    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.095;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(4150 + Math.random() * 140, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.016, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  private playTreeFrogPhrase(ctx: AudioContext, dest: GainNode): void {
    const now = ctx.currentTime;
    const calls = 2;
    for (let i = 0; i < calls; i++) {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + Math.random() * 55, t);
      osc.frequency.exponentialRampToValueAtTime(760 + Math.random() * 80, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.028, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  private playSoftBambooChime(ctx: AudioContext, dest: GainNode): void {
    const now = ctx.currentTime;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.024, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  public playPrideRainbowChime(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = this.ctx || new AudioCtx();
      this.ctx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    } catch {
      // ignore audio context restrictions
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.chirpTimer !== null) {
      window.clearTimeout(this.chirpTimer);
      this.chirpTimer = null;
    }
    if (this.cricketTimer !== null) {
      window.clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }
    if (this.frogTimer !== null) {
      window.clearTimeout(this.frogTimer);
      this.frogTimer = null;
    }
    if (this.ctx && this.masterGain) {
      try {
        const t = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(t);
        this.masterGain.gain.setTargetAtTime(0.0001, t, 0.08);
      } catch {
        // ignore
      }
    }
    const src = this.noiseSource;
    this.noiseSource = null;
    if (src) {
      window.setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }, 220);
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }
}

export const jungleAudioEngine = new JungleAudioEngine();
