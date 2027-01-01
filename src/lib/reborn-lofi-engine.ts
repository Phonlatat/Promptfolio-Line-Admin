/**
 * Reborn Sky Opening · Web Audio Anime OP & Lo-Fi Synthesizer
 * -----------------------------------------------------------
 * Original, royalty-free 2000s shōnen anime opening inspired track
 * ("Hyper Sky · Opening Theme") using the iconic Royal Road (IV-V-iii-vi)
 * progression in D Major / B Minor.
 *
 * Modes:
 * - "op"   (default, 136 BPM): Energetic J-Rock anime OP — soaring detuned
 *   lead synth-guitar with vibrato, syncopated piano/guitar chug, driving
 *   8th-note octave bass, punchy rock drums, crash cymbals & bar-8/16 fills.
 * - "lofi" (92 BPM): Warm nostalgic sunset Lo-Fi remix of the exact same
 *   anime OP melody — mellow Rhodes chords, starry bell lead & soft brush groove.
 */

export type RebornAudioMode = "op" | "lofi";

const TOTAL_STEPS = 256; // 16 bars (8-bar Verse/Build + 8-bar Soaring Chorus)
const LOOKAHEAD_MS = 45;
const SCHEDULE_AHEAD_SEC = 0.14;

const NOTE: Record<string, number> = {
  D2: 73.42,
  E2: 82.41,
  Fs2: 92.5,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  Cs3: 138.59,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  Cs6: 1108.73,
  D6: 1174.66,
};

interface BarHarmony {
  bass: number;
  chord: number[];
  /** Optional split chord at beat 3 (step 8 of bar) */
  secondHalf?: {
    bass: number;
    chord: number[];
  };
}

// 16-bar Royal Road Anime Opening Harmony in D Major
const BARS: BarHarmony[] = [
  // ── Section A: Energetic Opening Verse / Build (Bars 1–8) ──
  // Bar 1: Gmaj7
  { bass: NOTE.G2, chord: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.Fs4] },
  // Bar 2: A6
  { bass: NOTE.A2, chord: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.Fs4] },
  // Bar 3: F#m7
  { bass: NOTE.Fs2, chord: [NOTE.Fs3, NOTE.A3, NOTE.Cs4, NOTE.E4] },
  // Bar 4: Bm7
  { bass: NOTE.B2, chord: [NOTE.B3, NOTE.D4, NOTE.Fs4, NOTE.A4] },
  // Bar 5: Em7
  { bass: NOTE.E2, chord: [NOTE.E3, NOTE.G3, NOTE.B3, NOTE.D4] },
  // Bar 6: A7sus4 -> A7
  {
    bass: NOTE.A2,
    chord: [NOTE.A3, NOTE.D4, NOTE.E4, NOTE.G4],
    secondHalf: { bass: NOTE.A2, chord: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.G4] },
  },
  // Bar 7: Dmaj7 -> D/F#
  {
    bass: NOTE.D2,
    chord: [NOTE.D3, NOTE.Fs3, NOTE.A3, NOTE.Cs4],
    secondHalf: { bass: NOTE.Fs2, chord: [NOTE.D3, NOTE.Fs3, NOTE.A3, NOTE.D4] },
  },
  // Bar 8: G -> A (Pre-Chorus Lift!)
  {
    bass: NOTE.G2,
    chord: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.G4],
    secondHalf: { bass: NOTE.A2, chord: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4] },
  },

  // ── Section B: Hyper Dying Will Chorus (Bars 9–16) ──
  // Bar 9: Gmaj7 (Crash!)
  { bass: NOTE.G2, chord: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.Fs4] },
  // Bar 10: A
  { bass: NOTE.A2, chord: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4] },
  // Bar 11: F#m7
  { bass: NOTE.Fs2, chord: [NOTE.Fs3, NOTE.A3, NOTE.Cs4, NOTE.E4] },
  // Bar 12: Bm7
  { bass: NOTE.B2, chord: [NOTE.B3, NOTE.D4, NOTE.Fs4, NOTE.A4] },
  // Bar 13: Em7
  { bass: NOTE.E2, chord: [NOTE.E3, NOTE.G3, NOTE.B3, NOTE.D4] },
  // Bar 14: F#m7
  { bass: NOTE.Fs2, chord: [NOTE.Fs3, NOTE.A3, NOTE.Cs4, NOTE.E4] },
  // Bar 15: Gmaj7
  { bass: NOTE.G2, chord: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.Fs4] },
  // Bar 16: A7sus4 -> A7 (Turnaround Fill!)
  {
    bass: NOTE.A2,
    chord: [NOTE.A3, NOTE.D4, NOTE.E4, NOTE.G4],
    secondHalf: { bass: NOTE.A2, chord: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4] },
  },
];

interface LeadNote {
  step: number; // 0..255
  freq: number;
  dur: number; // in 16th steps
  vel?: number;
  vibrato?: boolean;
}

// Catchy, bright, soaring shōnen anime OP melody (16 bars)
const LEAD_MELODY: LeadNote[] = [
  // ── Verse / Opening Riff (Bars 1–4) ──
  // Bar 1 (Gmaj7): bright rising pickup hook
  { step: 0, freq: NOTE.Fs5, dur: 2, vel: 0.9 },
  { step: 2, freq: NOTE.G5, dur: 2, vel: 0.88 },
  { step: 4, freq: NOTE.A5, dur: 4, vel: 0.95 },
  { step: 8, freq: NOTE.D5, dur: 2, vel: 0.82 },
  { step: 10, freq: NOTE.E5, dur: 2, vel: 0.85 },
  { step: 12, freq: NOTE.Fs5, dur: 4, vel: 0.9 },

  // Bar 2 (A6): syncopated lift
  { step: 16, freq: NOTE.E5, dur: 2, vel: 0.88 },
  { step: 18, freq: NOTE.Fs5, dur: 2, vel: 0.85 },
  { step: 20, freq: NOTE.G5, dur: 3, vel: 0.92 },
  { step: 23, freq: NOTE.Fs5, dur: 3, vel: 0.86 },
  { step: 26, freq: NOTE.E5, dur: 4, vel: 0.88 },
  { step: 30, freq: NOTE.D5, dur: 2, vel: 0.78 },

  // Bar 3 (F#m7): bright leap
  { step: 32, freq: NOTE.Cs5, dur: 2, vel: 0.84 },
  { step: 34, freq: NOTE.D5, dur: 2, vel: 0.86 },
  { step: 36, freq: NOTE.E5, dur: 4, vel: 0.92 },
  { step: 40, freq: NOTE.A5, dur: 4, vel: 0.96, vibrato: true },
  { step: 44, freq: NOTE.G5, dur: 2, vel: 0.85 },
  { step: 46, freq: NOTE.Fs5, dur: 2, vel: 0.84 },

  // Bar 4 (Bm7): heroic resolution
  { step: 48, freq: NOTE.D5, dur: 6, vel: 0.9, vibrato: true },
  { step: 54, freq: NOTE.E5, dur: 2, vel: 0.8 },
  { step: 56, freq: NOTE.Fs5, dur: 4, vel: 0.88 },
  { step: 60, freq: NOTE.D5, dur: 4, vel: 0.82 },

  // ── Pre-Chorus Build (Bars 5–8) ──
  // Bar 5 (Em7)
  { step: 64, freq: NOTE.E5, dur: 2, vel: 0.86 },
  { step: 66, freq: NOTE.Fs5, dur: 2, vel: 0.88 },
  { step: 68, freq: NOTE.G5, dur: 4, vel: 0.92 },
  { step: 72, freq: NOTE.B5, dur: 4, vel: 0.95 },
  { step: 76, freq: NOTE.A5, dur: 2, vel: 0.88 },
  { step: 78, freq: NOTE.G5, dur: 2, vel: 0.84 },

  // Bar 6 (A7sus4 -> A7)
  { step: 80, freq: NOTE.Fs5, dur: 3, vel: 0.9 },
  { step: 83, freq: NOTE.G5, dur: 3, vel: 0.9 },
  { step: 86, freq: NOTE.A5, dur: 6, vel: 0.96, vibrato: true },
  { step: 92, freq: NOTE.E5, dur: 4, vel: 0.82 },

  // Bar 7 (Dmaj7 -> D/F#)
  { step: 96, freq: NOTE.Fs5, dur: 6, vel: 0.92, vibrato: true },
  { step: 102, freq: NOTE.E5, dur: 2, vel: 0.82 },
  { step: 104, freq: NOTE.D5, dur: 4, vel: 0.86 },
  { step: 108, freq: NOTE.A4, dur: 4, vel: 0.8 },

  // Bar 8 (G -> A): energetic climb into Chorus!
  { step: 112, freq: NOTE.B4, dur: 2, vel: 0.85 },
  { step: 114, freq: NOTE.D5, dur: 2, vel: 0.88 },
  { step: 116, freq: NOTE.G5, dur: 4, vel: 0.94 },
  { step: 120, freq: NOTE.A5, dur: 3, vel: 0.96 },
  { step: 123, freq: NOTE.B5, dur: 3, vel: 0.98 },
  { step: 126, freq: NOTE.Cs6, dur: 2, vel: 1.0 },

  // ── Hyper Dying Will Chorus (Bars 9–16) ──
  // Bar 9 (Gmaj7 — soaring high D6 peak!)
  { step: 128, freq: NOTE.D6, dur: 6, vel: 1.0, vibrato: true },
  { step: 134, freq: NOTE.Cs6, dur: 2, vel: 0.9 },
  { step: 136, freq: NOTE.B5, dur: 4, vel: 0.94 },
  { step: 140, freq: NOTE.A5, dur: 4, vel: 0.9 },

  // Bar 10 (A — anthemic answer)
  { step: 144, freq: NOTE.B5, dur: 3, vel: 0.94 },
  { step: 147, freq: NOTE.A5, dur: 3, vel: 0.9 },
  { step: 150, freq: NOTE.Fs5, dur: 4, vel: 0.92 },
  { step: 154, freq: NOTE.E5, dur: 2, vel: 0.84 },
  { step: 156, freq: NOTE.Fs5, dur: 2, vel: 0.88 },
  { step: 158, freq: NOTE.A5, dur: 2, vel: 0.92 },

  // Bar 11 (F#m7 — starry bounce)
  { step: 160, freq: NOTE.A5, dur: 4, vel: 0.95 },
  { step: 164, freq: NOTE.Cs6, dur: 4, vel: 0.98, vibrato: true },
  { step: 168, freq: NOTE.B5, dur: 3, vel: 0.92 },
  { step: 171, freq: NOTE.A5, dur: 3, vel: 0.88 },
  { step: 174, freq: NOTE.Fs5, dur: 2, vel: 0.85 },

  // Bar 12 (Bm7 — emotional hook)
  { step: 176, freq: NOTE.D5, dur: 2, vel: 0.86 },
  { step: 178, freq: NOTE.Fs5, dur: 2, vel: 0.9 },
  { step: 180, freq: NOTE.B5, dur: 6, vel: 0.96, vibrato: true },
  { step: 186, freq: NOTE.A5, dur: 2, vel: 0.88 },
  { step: 188, freq: NOTE.G5, dur: 4, vel: 0.88 },

  // Bar 13 (Em7 — driving cadence)
  { step: 192, freq: NOTE.G5, dur: 3, vel: 0.92 },
  { step: 195, freq: NOTE.A5, dur: 3, vel: 0.92 },
  { step: 198, freq: NOTE.B5, dur: 4, vel: 0.96 },
  { step: 202, freq: NOTE.G5, dur: 2, vel: 0.86 },
  { step: 204, freq: NOTE.E5, dur: 4, vel: 0.84 },

  // Bar 14 (F#m7 — rising back up)
  { step: 208, freq: NOTE.Fs5, dur: 3, vel: 0.9 },
  { step: 211, freq: NOTE.A5, dur: 3, vel: 0.94 },
  { step: 214, freq: NOTE.Cs6, dur: 4, vel: 0.96 },
  { step: 218, freq: NOTE.B5, dur: 2, vel: 0.9 },
  { step: 220, freq: NOTE.A5, dur: 4, vel: 0.9 },

  // Bar 15 (Gmaj7 — triumphant sky sustain)
  { step: 224, freq: NOTE.B5, dur: 4, vel: 0.96 },
  { step: 228, freq: NOTE.D6, dur: 6, vel: 1.0, vibrato: true },
  { step: 234, freq: NOTE.Cs6, dur: 2, vel: 0.9 },
  { step: 236, freq: NOTE.B5, dur: 4, vel: 0.92 },

  // Bar 16 (A7sus4 -> A7 — exciting turnaround!)
  { step: 240, freq: NOTE.A5, dur: 6, vel: 0.95, vibrato: true },
  { step: 246, freq: NOTE.G5, dur: 2, vel: 0.86 },
  { step: 248, freq: NOTE.Fs5, dur: 4, vel: 0.9 },
  { step: 252, freq: NOTE.E5, dur: 4, vel: 0.86 },
];

const LEAD_BY_STEP = new Map<number, LeadNote>();
for (const n of LEAD_MELODY) LEAD_BY_STEP.set(n.step, n);

// J-Rock syncopated chord strum steps within a 16-step bar
const OP_STRUM_STEPS = new Set([0, 3, 6, 8, 11, 14]);

export class RebornLofiEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;
  private onPlayingChange: ((playing: boolean) => void) | null = null;
  private currentStep = 0;
  private nextStepTime = 0;
  private volume = 0.36;
  private muted = false;
  private mode: RebornAudioMode = "op";

  private getStepSec(): number {
    const bpm = this.mode === "op" ? 136 : 92;
    return 60 / bpm / 4;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    // Gentle compressor keeps energetic OP drums & synth balanced and crisp
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.16;

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = "lowpass";
    masterFilter.frequency.value = this.mode === "op" ? 11500 : 4200;
    masterFilter.Q.value = 0.5;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.9;

    // Bright anime sky echo (dotted 8th delay)
    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = this.getStepSec() * 3;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 3200;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.24;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayWet);
    delayWet.connect(masterFilter);

    musicBus.connect(masterFilter);
    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterGain = masterGain;
    this.musicBus = musicBus;
    this.masterFilter = masterFilter;
    this.delayNode = delayNode;
    this.analyser = analyser;
    this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.noiseBuffer = this.createNoiseBuffer(ctx, 1.5);

    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private applyEffectiveGain() {
    if (!this.ctx || !this.masterGain) return;
    const target =
      this.isPlaying && !this.muted ? Math.max(0.0001, this.volume) : 0.0001;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.045);
  }

  public setOnPlayingChange(cb: ((playing: boolean) => void) | null): void {
    this.onPlayingChange = cb;
  }

  public async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.onPlayingChange?.(true);
    this.nextStepTime = ctx.currentTime + 0.04;
    this.applyEffectiveGain();

    this.timerId = setInterval(() => this.scheduler(), LOOKAHEAD_MS);
    return true;
  }

  public pause(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.onPlayingChange?.(false);
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.applyEffectiveGain();
  }

  public setVolume(nextVol: number): void {
    this.volume = Math.min(1, Math.max(0, nextVol));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    this.applyEffectiveGain();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyEffectiveGain();
  }

  public setMode(mode: RebornAudioMode): void {
    this.mode = mode;
    if (this.ctx) {
      if (this.masterFilter) {
        this.masterFilter.frequency.setTargetAtTime(
          mode === "op" ? 11500 : 4200,
          this.ctx.currentTime,
          0.1
        );
      }
      if (this.delayNode) {
        this.delayNode.delayTime.setTargetAtTime(
          this.getStepSec() * 3,
          this.ctx.currentTime,
          0.1
        );
      }
    }
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public getVisualizerLevels(barCount = 12): { bars: number[]; energy: number } {
    if (!this.analyser || !this.freqData || !this.isPlaying || this.muted) {
      return { bars: new Array(barCount).fill(0), energy: 0 };
    }

    this.analyser.getByteFrequencyData(this.freqData);
    const bars: number[] = [];
    const usableBins = Math.min(this.freqData.length, 24);
    const step = usableBins / barCount;
    let sum = 0;

    for (let i = 0; i < barCount; i++) {
      const startIdx = Math.floor(i * step);
      const endIdx = Math.max(startIdx + 1, Math.floor((i + 1) * step));
      let acc = 0;
      for (let b = startIdx; b < endIdx; b++) {
        acc += this.freqData[b] ?? 0;
      }
      const norm = Math.min(1, acc / ((endIdx - startIdx) * 185));
      bars.push(norm);
      sum += norm;
    }

    return { bars, energy: Math.min(1, sum / barCount) };
  }

  public dispose(): void {
    this.pause();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.musicBus = null;
    this.masterFilter = null;
    this.delayNode = null;
    this.analyser = null;
    this.freqData = null;
  }

  private scheduler() {
    if (!this.ctx || !this.isPlaying) return;
    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const stepSec = this.getStepSec();
      this.scheduleStep(this.currentStep, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
    }
  }

  private scheduleStep(step: number, time: number, stepSec: number) {
    if (!this.ctx || !this.musicBus) return;

    const barIdx = Math.floor(step / 16);
    const stepInBar = step % 16;
    const isChorus = barIdx >= 8;
    const bar = BARS[barIdx];
    const active =
      stepInBar >= 8 && bar.secondHalf ? bar.secondHalf : bar;

    const isOp = this.mode === "op";

    // 1. Lead Melody
    const lead = LEAD_BY_STEP.get(step);
    if (lead) {
      if (isOp) {
        this.playAnimeLead(
          lead.freq,
          lead.dur * stepSec,
          lead.vel ?? 0.9,
          Boolean(lead.vibrato),
          isChorus,
          time
        );
      } else {
        this.playLofiBellLead(lead.freq, lead.dur * stepSec, lead.vel ?? 0.85, time);
      }
    }

    // 2. Harmony & Rhythm Chords
    if (isOp) {
      // Energetic J-Rock syncopated rhythm piano/guitar stabs
      if (OP_STRUM_STEPS.has(stepInBar)) {
        const accent = stepInBar === 0 || stepInBar === 8 ? 1.0 : 0.72;
        this.playJRockChordStab(
          active.chord,
          stepSec * (stepInBar === 0 ? 2.6 : 1.8),
          accent * (isChorus ? 1.15 : 0.95),
          time
        );
      }
      // Subtle soaring pad shimmer on Chorus bar starts
      if (isChorus && stepInBar === 0) {
        this.playSkyPad(active.chord, stepSec * 16, time);
      }
    } else {
      // Chill Lo-Fi warm Rhodes chords on bar start (and split bar beat 3)
      if (stepInBar === 0 || (stepInBar === 8 && bar.secondHalf)) {
        const durSteps = bar.secondHalf ? 8 : 16;
        this.playLofiRhodes(active.chord, durSteps * stepSec, time);
      }
    }

    // 3. Bassline
    if (isOp) {
      // Driving 8th-note anime J-Rock octave bass!
      if (stepInBar % 2 === 0) {
        const octaveUp = isChorus
          ? stepInBar % 4 === 2
          : stepInBar === 6 || stepInBar === 14;
        const bassFreq = octaveUp ? active.bass * 2 : active.bass;
        this.playRockBass(bassFreq, stepSec * 1.75, octaveUp ? 0.14 : 0.19, time);
      }
    } else {
      // Smooth lo-fi sub bass
      if (stepInBar === 0 || (stepInBar === 8 && bar.secondHalf)) {
        const durSteps = bar.secondHalf ? 8 : 16;
        this.playLofiBass(active.bass, durSteps * stepSec, time);
      }
    }

    // 4. Drums & Cymbals
    if (isOp) {
      const isFillBar = barIdx === 7 || barIdx === 15;

      // Crash cymbal on Section A & Chorus downbeats
      if ((barIdx === 0 || barIdx === 8) && stepInBar === 0) {
        this.playCrashCymbal(time);
      }

      if (isFillBar && stepInBar >= 12) {
        // Energetic anime snare/tom fill launching into next section!
        const fillAccent = 0.09 + (stepInBar - 12) * 0.025;
        this.playRockSnare(time, fillAccent);
        if (stepInBar === 12 || stepInBar === 14) {
          this.playRockKick(time, 0.24);
        }
      } else {
        // Classic driving J-Rock anime OP drum beat
        const kickSteps = isChorus ? [0, 6, 8, 10] : [0, 6, 10];
        if (kickSteps.includes(stepInBar)) {
          this.playRockKick(time, stepInBar === 0 ? 0.36 : 0.28);
        }
        if (stepInBar === 4 || stepInBar === 12) {
          this.playRockSnare(time, isChorus ? 0.16 : 0.13);
        }
        if (stepInBar % 2 === 0) {
          const openHat = isChorus && (stepInBar === 2 || stepInBar === 14);
          this.playHiHat(time, openHat ? 0.055 : 0.032, openHat ? 0.12 : 0.045);
        }
      }
    } else {
      // Chill Lo-Fi gentle beat
      const swing = step % 2 === 1 ? 0.012 : 0;
      if (stepInBar === 0 || stepInBar === 10) {
        this.playRockKick(time, 0.22);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.playBrushSnare(time);
      }
      if (stepInBar % 2 === 0) {
        this.playHiHat(time + swing, 0.02, 0.04);
      }
    }
  }

  /* ── Instrument Voices ── */

  /** Bright, singing J-Rock anime synth-guitar lead with expressive vibrato */
  private playAnimeLead(
    freq: number,
    duration: number,
    vel: number,
    vibrato: boolean,
    isChorus: boolean,
    time: number
  ) {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const delay = this.delayNode;

    const osc1 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-5, time);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(6, time);

    // Subtle harmonic sparkle octave on Chorus hero notes
    let osc3: OscillatorNode | null = null;
    let osc3Gain: GainNode | null = null;
    if (isChorus) {
      osc3 = ctx.createOscillator();
      osc3.type = "sine";
      osc3.frequency.setValueAtTime(freq * 2, time);
      osc3Gain = ctx.createGain();
      osc3Gain.gain.value = 0.12;
    }

    // Expressive vibrato LFO on sustained hero notes
    let lfo: OscillatorNode | null = null;
    if (vibrato && duration > 0.28) {
      lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 5.6;
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(9, time + 0.16);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.detune);
      lfoGain.connect(osc2.detune);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(isChorus ? 4600 : 3600, time);
    filter.frequency.exponentialRampToValueAtTime(
      1700,
      time + Math.max(0.18, duration)
    );

    const env = ctx.createGain();
    const peak = (isChorus ? 0.125 : 0.105) * vel;
    const stopAt = time + duration + 0.22;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.012);
    env.gain.exponentialRampToValueAtTime(peak * 0.72, time + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc1.connect(filter);
    osc2.connect(filter);
    if (osc3 && osc3Gain) {
      osc3.connect(osc3Gain);
      osc3Gain.connect(filter);
    }
    filter.connect(env);
    env.connect(out);
    if (delay) env.connect(delay);

    osc1.start(time);
    osc2.start(time);
    osc3?.start(time);
    lfo?.start(time);

    osc1.stop(stopAt + 0.04);
    osc2.stop(stopAt + 0.04);
    osc3?.stop(stopAt + 0.04);
    lfo?.stop(stopAt + 0.04);
  }

  /** Syncopated bright J-Rock piano / rhythm guitar chord stab */
  private playJRockChordStab(
    freqs: number[],
    duration: number,
    accent: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    freqs.forEach((freq, idx) => {
      const start = time + idx * 0.006;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime((idx - 1.5) * 4, start);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(950, start + duration);

      const gain = ctx.createGain();
      const peak = 0.036 * accent;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.06);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(start);
      osc.stop(start + duration + 0.09);
    });
  }

  /** Warm soaring string-pad layer behind the Chorus */
  private playSkyPad(freqs: number[], duration: number, time: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    freqs.slice(1).forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq * 2, time);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1800;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.022, time + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(time);
      osc.stop(time + duration + 0.2);
    });
  }

  /** Punchy driving 8th-note J-Rock bass */
  private playRockBass(
    freq: number,
    duration: number,
    peak: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(720, time);
    filter.frequency.exponentialRampToValueAtTime(280, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, time + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.04);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(time);
    sub.start(time);
    osc.stop(time + duration + 0.06);
    sub.stop(time + duration + 0.06);
  }

  /** Chill Lo-Fi starry bell lead */
  private playLofiBellLead(
    freq: number,
    duration: number,
    vel: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const delay = this.delayNode;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    const overtone = ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, time);
    const otGain = ctx.createGain();
    otGain.gain.setValueAtTime(0.12, time);
    otGain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    const env = ctx.createGain();
    const peak = 0.115 * vel;
    const stopAt = time + Math.max(duration + 0.3, 0.6);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc.connect(env);
    overtone.connect(otGain);
    otGain.connect(env);
    env.connect(out);
    if (delay) env.connect(delay);

    osc.start(time);
    overtone.start(time);
    osc.stop(stopAt + 0.05);
    overtone.stop(stopAt + 0.05);
  }

  /** Warm Rhodes chords for Chill Lo-Fi mode */
  private playLofiRhodes(freqs: number[], duration: number, time: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    freqs.forEach((freq, idx) => {
      const start = time + idx * 0.016;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, start);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1250, start);
      filter.frequency.exponentialRampToValueAtTime(650, start + duration);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(start);
      osc.stop(start + duration + 0.2);
    });
  }

  /** Warm sub bass for Chill Lo-Fi mode */
  private playLofiBass(freq: number, duration: number, time: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.15, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + duration + 0.12);
  }

  /* ── Drums ── */

  private playRockKick(time: number, level: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(138, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.085);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  private playRockSnare(time: number, level: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    // Snare body thump
    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(215, time);
    body.frequency.exponentialRampToValueAtTime(120, time + 0.08);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(level * 0.7, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(time);
    body.stop(time + 0.13);

    // Crisp snare wire snap
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2600;
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(time);
      src.stop(time + 0.16);
    }
  }

  private playBrushSnare(time: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1600;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.068, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + 0.15);
  }

  private playHiHat(time: number, level: number, decay: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + decay + 0.02);
  }

  private playCrashCymbal(time: number) {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 4800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.08, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + 0.78);
  }
}
