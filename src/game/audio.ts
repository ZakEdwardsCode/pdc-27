import type { WalkOn } from '../types';

type CrowdMood = 'arena' | 'pub' | 'none';

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

interface WalkPattern {
  bpm: number;
  bassRoot: number;
  leadRoot: number;
  bassType: OscillatorType;
  leadType: OscillatorType;
  bass: Array<number | null>;
  lead: Array<number | null>;
  kick: number[];
  snare: number[];
  hat: number[];
}

const STEP = 16;

function patt(
  root: number, leadRoot: number, bassRoot: number,
  bassOffsets: Array<number | null>, bassType: OscillatorType, leadType: OscillatorType,
  leadOffsets: Array<number | null>, kick: number[], snare: number[], hat: number[],
): { lead: Array<number | null>; bass: Array<number | null>; kick: number[]; snare: number[]; hat: number[] } {
  void root;
  void bassRoot;
  void bassType;
  void leadType;
  const bass = Array.from({ length: STEP }, (_, i) => {
    const v = bassOffsets[i];
    return v === null || v === undefined ? null : v;
  });
  const lead = Array.from({ length: STEP }, (_, i) => {
    const v = leadOffsets[i];
    return v === null || v === undefined ? null : leadRoot + v;
  });
  return { bass, lead, kick, snare, hat };
}

const WALK_PATTERNS: Record<WalkOn['mood'], WalkPattern> = (() => {
  const hype = patt(45, 69, 45,
    [0, null, 0, 12, 0, null, 12, 7, 0, null, 0, 12, 7, null, 10, 12], 'sawtooth', 'square',
    [0, null, 7, null, 10, null, 7, 12, 0, null, 7, null, 12, 10, 7, null],
    [0, 4, 8, 12], [4, 12], [2, 6, 10, 14]);
  const rock = patt(40, 64, 40,
    [0, 0, 7, 0, 0, 7, 10, 7, 0, 0, 7, 0, 12, 10, 7, 5], 'sawtooth', 'sawtooth',
    [0, null, null, 7, null, null, 10, null, 0, null, 7, null, 12, null, 10, 7],
    [0, 6, 8, 10], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14]);
  const anthem = patt(43, 67, 43,
    [0, null, 0, null, 7, null, 7, 12, 0, null, 0, null, 5, 7, 10, 12], 'triangle', 'triangle',
    [0, 4, 7, 12, 7, 4, 7, 10, 12, 10, 7, 4, 5, 7, 10, 12],
    [0, 8], [4, 12], [2, 6, 10, 14]);
  const cool = patt(33, 57, 33,
    [0, null, null, 0, null, 12, null, 0, null, null, 0, null, 7, null, 10, null], 'sine', 'triangle',
    [12, null, 7, null, 10, null, 7, null, 12, null, 15, null, 14, null, 10, null],
    [0, 8, 10], [4, 12], [2, 6, 10, 14]);
  const classic = patt(48, 72, 48,
    [0, 0, 4, 7, 7, null, 4, 0, 5, 5, 9, 12, 12, null, 7, 4], 'square', 'triangle',
    [0, null, 4, null, 7, null, 12, null, 9, null, 7, null, 4, 7, 12, null],
    [0, 8], [4, 12], [2, 6, 10, 14]);
  return {
    hype: { bpm: 126, bassRoot: 45, leadRoot: 69, bassType: 'sawtooth', leadType: 'square', ...hype },
    rock: { bpm: 108, bassRoot: 40, leadRoot: 64, bassType: 'sawtooth', leadType: 'sawtooth', ...rock },
    anthem: { bpm: 98, bassRoot: 43, leadRoot: 67, bassType: 'triangle', leadType: 'triangle', ...anthem },
    cool: { bpm: 112, bassRoot: 33, leadRoot: 57, bassType: 'sine', leadType: 'triangle', ...cool },
    classic: { bpm: 120, bassRoot: 48, leadRoot: 72, bassType: 'square', leadType: 'triangle', ...classic },
  };
})();

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private enabled = true;
  private crowdGain: GainNode | null = null;
  private crowdSrc: AudioBufferSourceNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdLevel = 0;
  private crowdMood: CrowdMood = 'none';
  private walkTimer: number | null = null;
  private walkBus: GainNode | null = null;
  private walkStep = 0;
  private walkPattern: WalkPattern | null = null;

  init(): void {
    if (this.ctx || typeof window === 'undefined') return;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? 0.9 : 0;
      this.master.connect(ctx.destination);
      // 2-second noise buffer used for crowds, snares and hats.
      const len = Math.floor(ctx.sampleRate * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = white * 0.55 + last * 2.5;
      }
      this.noise = buf;
      this.buildCrowd();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  private buildCrowd(): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master || this.crowdSrc) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    this.crowdSrc = src;
    this.crowdFilter = filter;
    this.crowdGain = gain;
    this.applyCrowd();
  }

  private applyCrowd(): void {
    const ctx = this.ctx;
    if (!ctx || !this.crowdGain || !this.crowdFilter) return;
    const now = ctx.currentTime;
    const level = this.enabled && this.crowdMood !== 'none' ? this.crowdLevel : 0;
    this.crowdGain.gain.setTargetAtTime(level, now, 0.5);
    this.crowdFilter.frequency.setTargetAtTime(this.crowdMood === 'pub' ? 190 : 340, now, 0.5);
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.04);
    }
    if (!on) this.stopWalkOn();
    this.applyCrowd();
  }

  /** Background crowd level (0..0.3). Kept quiet so it sits under the action. */
  setCrowd(level: number, mood: CrowdMood = 'arena'): void {
    this.crowdLevel = level;
    this.crowdMood = mood;
    this.buildCrowd();
    this.applyCrowd();
  }

  private tone(
    freq: number, start: number, dur: number, type: OscillatorType, gain: number,
    slideTo?: number, dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(dest ?? this.master ?? ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private noiseBurst(
    start: number, dur: number, gain: number, filterType: BiquadFilterType, freq: number, q = 0.8, dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(g).connect(dest ?? this.master ?? ctx.destination);
    src.start(start, Math.random());
    src.stop(start + dur + 0.03);
  }

  click(): void {
    const ctx = this.ctx;
    if (!ctx || !this.crowdGain) return;
    void this.crowdGain;
    const now = ctx.currentTime;
    this.tone(740, now, 0.05, 'sine', 0.07, 1100);
  }

  tick(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.tone(1500, ctx.currentTime, 0.025, 'sine', 0.04);
  }

  whoosh(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.18, 0.13, 'bandpass', 1300, 1.3);
    this.tone(420, now, 0.14, 'sine', 0.04, 180);
  }

  thud(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(150, now, 0.12, 'sine', 0.32, 48);
    this.noiseBurst(now, 0.05, 0.16, 'highpass', 1100, 0.7);
  }

  bust(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(130, now, 0.24, 'sawtooth', 0.12, 80);
    this.tone(98, now + 0.08, 0.3, 'sawtooth', 0.1, 62);
  }

  cheer(intensity = 1): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const peak = Math.min(0.55, 0.22 + 0.22 * intensity);
    this.noiseBurst(now, 1.5 + Math.min(1, intensity) * 0.5, peak, 'bandpass', 1050, 0.55);
    this.noiseBurst(now + 0.05, 1.1, peak * 0.55, 'lowpass', 420, 0.4);
    if (intensity >= 1.2) {
      // A couple of whistles for the big moments.
      for (let i = 0; i < 2; i += 1) {
        const t = now + 0.18 + i * 0.28;
        this.tone(1750 + i * 180, t, 0.16, 'sine', 0.035, 2300 + i * 160);
      }
    }
  }

  ooh(intensity = 0.6): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.noiseBurst(ctx.currentTime, 0.6, 0.16 * intensity + 0.05, 'lowpass', 520, 0.5);
  }

  fanfare(win: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;
    const notes = win ? [60, 64, 67, 72, 76] : [60, 57, 53, 48];
    const durs = win ? [0.14, 0.14, 0.14, 0.18, 0.5] : [0.22, 0.22, 0.26, 0.55];
    let t = now;
    notes.forEach((n, i) => {
      this.tone(midi(n), t, durs[i] + 0.12, 'triangle', 0.16);
      this.tone(midi(n - 12), t, durs[i] + 0.12, 'sawtooth', 0.05);
      t += durs[i];
    });
  }

  startWalkOn(mood: WalkOn['mood'] = 'hype'): void {
    this.init();
    this.resume();
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.stopWalkOn();
    const pattern = WALK_PATTERNS[mood] ?? WALK_PATTERNS.hype;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 0.35);
    bus.connect(this.master);
    this.walkBus = bus;
    this.walkPattern = pattern;
    this.walkStep = 0;
    const stepMs = 60000 / pattern.bpm / 4;
    const scheduleBar = () => {
      const c = this.ctx;
      const b = this.walkBus;
      const p = this.walkPattern;
      if (!c || !b || !p) return;
      const t0 = c.currentTime + 0.04;
      for (let step = 0; step < STEP; step += 1) {
        const t = t0 + step * (stepMs / 1000);
        const bOff = p.bass[step];
        if (bOff !== null) {
          this.tone(midi(p.bassRoot + bOff), t, (stepMs / 1000) * 0.9, p.bassType, 0.3, undefined, b);
        }
        const lOff = p.lead[step];
        if (lOff !== null) {
          this.tone(midi(lOff), t, (stepMs / 1000) * 1.7, p.leadType, 0.13, undefined, b);
        }
        if (p.kick.includes(step)) {
          this.tone(150, t, 0.2, 'sine', 0.62, 46, b);
        }
        if (p.snare.includes(step)) {
          this.noiseBurst(t, 0.13, 0.24, 'bandpass', 1900, 0.8, b);
        }
        if (p.hat.includes(step)) {
          this.noiseBurst(t, 0.035, 0.075, 'highpass', 7200, 0.7, b);
        }
      }
    };
    scheduleBar();
    this.walkTimer = window.setInterval(scheduleBar, stepMs * STEP);
  }

  stopWalkOn(): void {
    if (this.walkTimer !== null) {
      window.clearInterval(this.walkTimer);
      this.walkTimer = null;
    }
    if (this.walkBus && this.ctx) {
      const bus = this.walkBus;
      try {
        bus.gain.cancelScheduledValues(this.ctx.currentTime);
        bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        window.setTimeout(() => { try { bus.disconnect(); } catch { /* disconnected */ } }, 500);
      } catch {
        // ignore
      }
      this.walkBus = null;
    }
    this.walkPattern = null;
  }
}

export const audio = new GameAudio();
