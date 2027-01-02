/**
 * Reborn Sky Piano & Lo-Fi Engine (Web Audio API)
 * -----------------------------------------------
 * Studio-warm, additive-synthesized anime melody & lo-fi background engine
 * with a generated stereo hall ConvolverNode reverb — zero harsh sawtooth
 * buzz and zero external audio files.
 *
 * Modes:
 * - "melody" (default, 106 BPM): Emotional Anime Felt Piano + Crystal Music-Box
 *   duet with flowing left-hand broken arpeggios & soaring E-Major melody.
 * - "lofi"   (82 BPM): Cozy Tokyo-night Lo-Fi remix of the same melody with
 *   warm Rhodes electric piano chords, deep round sub bass, muted pillow kick,
 *   wooden rim-click groove, and whisper-soft vinyl room warmth.
 */

export type RebornAudioMode = "melody" | "lofi";
export type RebornTrackId = "sky" | "88";

export interface RebornTrackMeta {
  id: RebornTrackId;
  number: string;
  title: string;
  shortTitle: string;
  lofiShortTitle: string;
  melodySubtitle: { en: string; th: string };
  lofiSubtitle: { en: string; th: string };
  bpm: Record<RebornAudioMode, number>;
}

export const REBORN_TRACK_LIST: readonly RebornTrackMeta[] = [
  {
    id: "sky",
    number: "01",
    title: "Sky Melody · Reborn",
    shortTitle: "Sky Melody",
    lofiShortTitle: "Sky Lo-Fi",
    melodySubtitle: {
      en: "Felt Piano & Music Box · 106 BPM",
      th: "เมโลดี้เปียโน & กล่องดนตรี · 106 BPM",
    },
    lofiSubtitle: {
      en: "Cozy Rhodes Lo-Fi · 82 BPM",
      th: "โลไฟ Rhodes ชิลล์ๆ · 82 BPM",
    },
    bpm: { melody: 106, lofi: 82 },
  },
  {
    id: "88",
    number: "02",
    title: "88 · Reborn OP 4",
    shortTitle: "88 · Music Box",
    lofiShortTitle: "88 · Lo-Fi",
    melodySubtitle: {
      en: "Felt Piano & Music Box · 108 BPM",
      th: "เปียโน Felt & กล่องดนตรี · 108 BPM",
    },
    lofiSubtitle: {
      en: "Rhodes & EP Lo-Fi · 90 BPM",
      th: "โลไฟ Rhodes & EP · 90 BPM",
    },
    bpm: { melody: 108, lofi: 90 },
  },
] as const;

export const REBORN_TRACKS: Record<RebornTrackId, RebornTrackMeta> = {
  sky: REBORN_TRACK_LIST[0],
  "88": REBORN_TRACK_LIST[1],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const LOOKAHEAD_MS = 50;
const SCHEDULE_AHEAD_SEC = 0.16;

// E Major / C# Minor frequency table (Hz)
const N = {
  E2: 82.41,
  Fs2: 92.5,
  Gs2: 103.83,
  A2: 110.0,
  B2: 123.47,
  Cs3: 138.59,
  D3: 146.83,
  Ds3: 155.56,
  E3: 164.81,
  Fs3: 185.0,
  Gs3: 207.65,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  Ds4: 311.13,
  E4: 329.63,
  Fs4: 369.99,
  Gs4: 415.3,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  Ds5: 622.25,
  E5: 659.25,
  Fs5: 739.99,
  Gs5: 830.61,
  A5: 880.0,
  B5: 987.77,
} as const;

interface BarSpec {
  bass: number;
  /** 8 eighth-note left-hand piano arpeggio notes across the bar */
  arp: number[];
  /** Warm Rhodes voicing for Lo-Fi mode */
  voicing: number[];
  /** Optional second-half chord change at step 8 */
  secondHalf?: {
    bass: number;
    voicing: number[];
  };
}

// 16-bar nostalgic anime progression in E Major
const BARS: BarSpec[] = [
  // ── Verse (Bars 1–8): Warm, wistful & flowing ──
  // Bar 1: Amaj7
  {
    bass: N.A2,
    arp: [N.A2, N.E3, N.B3, N.Cs4, N.E4, N.Cs4, N.B3, N.E3],
    voicing: [N.A3, N.Cs4, N.E4, N.Gs4],
  },
  // Bar 2: Badd9
  {
    bass: N.B2,
    arp: [N.B2, N.Fs3, N.Cs4, N.Ds4, N.Fs4, N.Ds4, N.Cs4, N.Fs3],
    voicing: [N.B3, N.Ds4, N.Fs4, N.Cs5],
  },
  // Bar 3: G#m7
  {
    bass: N.Gs2,
    arp: [N.Gs2, N.Ds3, N.Fs3, N.B3, N.Ds4, N.B3, N.Fs3, N.Ds3],
    voicing: [N.Gs3, N.B3, N.Ds4, N.Fs4],
  },
  // Bar 4: C#m9
  {
    bass: N.Cs3,
    arp: [N.Cs3, N.Gs3, N.Ds4, N.E4, N.Gs4, N.E4, N.Ds4, N.Gs3],
    voicing: [N.Cs4, N.E4, N.Gs4, N.Ds5],
  },
  // Bar 5: F#m9
  {
    bass: N.Fs2,
    arp: [N.Fs2, N.Cs3, N.Gs3, N.A3, N.Cs4, N.A3, N.Gs3, N.Cs3],
    voicing: [N.Fs3, N.A3, N.Cs4, N.Gs4],
  },
  // Bar 6: B9sus4 -> B7
  {
    bass: N.B2,
    arp: [N.B2, N.Fs3, N.A3, N.E4, N.B2, N.Fs3, N.A3, N.Ds4],
    voicing: [N.B3, N.E4, N.Fs4, N.A4],
    secondHalf: { bass: N.B2, voicing: [N.B3, N.Ds4, N.Fs4, N.A4] },
  },
  // Bar 7: Emaj7
  {
    bass: N.E2,
    arp: [N.E2, N.B2, N.Fs3, N.Gs3, N.B3, N.Gs3, N.Fs3, N.B2],
    voicing: [N.E3, N.Gs3, N.B3, N.Ds4],
  },
  // Bar 8: E7/G# (warm lift into Chorus)
  {
    bass: N.Gs2,
    arp: [N.Gs2, N.E3, N.B3, N.D4, N.E4, N.D4, N.B3, N.E3],
    voicing: [N.Gs3, N.B3, N.D4, N.E4],
  },

  // ── Chorus (Bars 9–16): Soaring starry sky release ──
  // Bar 9: Amaj7
  {
    bass: N.A2,
    arp: [N.A2, N.E3, N.Cs4, N.E4, N.Gs4, N.E4, N.Cs4, N.E3],
    voicing: [N.A3, N.Cs4, N.E4, N.Gs4],
  },
  // Bar 10: Badd9
  {
    bass: N.B2,
    arp: [N.B2, N.Fs3, N.Ds4, N.Fs4, N.B4, N.Fs4, N.Ds4, N.Fs3],
    voicing: [N.B3, N.Ds4, N.Fs4, N.Cs5],
  },
  // Bar 11: G#m7
  {
    bass: N.Gs2,
    arp: [N.Gs2, N.Ds3, N.B3, N.Ds4, N.Fs4, N.Ds4, N.B3, N.Ds3],
    voicing: [N.Gs3, N.B3, N.Ds4, N.Fs4],
  },
  // Bar 12: C#m9
  {
    bass: N.Cs3,
    arp: [N.Cs3, N.Gs3, N.E4, N.Gs4, N.B4, N.Gs4, N.E4, N.Gs3],
    voicing: [N.Cs4, N.E4, N.Gs4, N.Ds5],
  },
  // Bar 13: F#m9
  {
    bass: N.Fs2,
    arp: [N.Fs2, N.Cs3, N.A3, N.Cs4, N.E4, N.Cs4, N.A3, N.Cs3],
    voicing: [N.Fs3, N.A3, N.Cs4, N.Gs4],
  },
  // Bar 14: G#m7
  {
    bass: N.Gs2,
    arp: [N.Gs2, N.Ds3, N.B3, N.Ds4, N.Fs4, N.Ds4, N.B3, N.Ds3],
    voicing: [N.Gs3, N.B3, N.Ds4, N.Fs4],
  },
  // Bar 15: Amaj7 -> B7
  {
    bass: N.A2,
    arp: [N.A2, N.E3, N.Cs4, N.E4, N.B2, N.Fs3, N.Ds4, N.Fs4],
    voicing: [N.A3, N.Cs4, N.E4, N.Gs4],
    secondHalf: { bass: N.B2, voicing: [N.B3, N.Ds4, N.Fs4, N.A4] },
  },
  // Bar 16: Emaj7 (glowing home cadence)
  {
    bass: N.E2,
    arp: [N.E2, N.B2, N.Gs3, N.B3, N.E4, N.Gs4, N.B4, N.Gs4],
    voicing: [N.E3, N.Gs3, N.B3, N.Ds4],
  },
];

interface MelodyNote {
  step: number; // 0..255
  freq: number;
  dur: number; // in 16th steps
  vel?: number; // expressive dynamics 0..1
  bell?: boolean; // gentle music-box double
}

// Expressive, singable, nostalgic anime melody (16 bars)
const MELODY: MelodyNote[] = [
  // ── Verse (Bars 1–8) ──
  // Bar 1 (Amaj7)
  { step: 0, freq: N.Cs5, dur: 4, vel: 0.78 },
  { step: 4, freq: N.E5, dur: 4, vel: 0.85, bell: true },
  { step: 8, freq: N.Gs5, dur: 4, vel: 0.9, bell: true },
  { step: 12, freq: N.Fs5, dur: 2, vel: 0.8 },
  { step: 14, freq: N.E5, dur: 2, vel: 0.76 },

  // Bar 2 (Badd9)
  { step: 16, freq: N.Ds5, dur: 3, vel: 0.82 },
  { step: 19, freq: N.E5, dur: 3, vel: 0.84 },
  { step: 22, freq: N.Fs5, dur: 4, vel: 0.88, bell: true },
  { step: 26, freq: N.E5, dur: 2, vel: 0.78 },
  { step: 28, freq: N.Ds5, dur: 2, vel: 0.75 },
  { step: 30, freq: N.B4, dur: 2, vel: 0.7 },

  // Bar 3 (G#m7)
  { step: 32, freq: N.B4, dur: 3, vel: 0.74 },
  { step: 35, freq: N.Ds5, dur: 3, vel: 0.8 },
  { step: 38, freq: N.Fs5, dur: 4, vel: 0.88, bell: true },
  { step: 42, freq: N.Gs5, dur: 2, vel: 0.86 },
  { step: 44, freq: N.Fs5, dur: 2, vel: 0.8 },
  { step: 46, freq: N.Ds5, dur: 2, vel: 0.74 },

  // Bar 4 (C#m9)
  { step: 48, freq: N.E5, dur: 8, vel: 0.86, bell: true },
  { step: 56, freq: N.Ds5, dur: 3, vel: 0.75 },
  { step: 59, freq: N.Cs5, dur: 3, vel: 0.72 },
  { step: 62, freq: N.B4, dur: 2, vel: 0.68 },

  // Bar 5 (F#m9)
  { step: 64, freq: N.A4, dur: 3, vel: 0.74 },
  { step: 67, freq: N.Cs5, dur: 3, vel: 0.8 },
  { step: 70, freq: N.E5, dur: 4, vel: 0.86, bell: true },
  { step: 74, freq: N.Fs5, dur: 2, vel: 0.84 },
  { step: 76, freq: N.E5, dur: 2, vel: 0.78 },
  { step: 78, freq: N.Cs5, dur: 2, vel: 0.74 },

  // Bar 6 (B9sus4 -> B7)
  { step: 80, freq: N.Ds5, dur: 3, vel: 0.8 },
  { step: 83, freq: N.E5, dur: 3, vel: 0.84 },
  { step: 86, freq: N.Fs5, dur: 6, vel: 0.9, bell: true },
  { step: 92, freq: N.Ds5, dur: 4, vel: 0.78 },

  // Bar 7 (Emaj7)
  { step: 96, freq: N.E5, dur: 8, vel: 0.86, bell: true },
  { step: 104, freq: N.B4, dur: 4, vel: 0.72 },
  { step: 108, freq: N.Cs5, dur: 2, vel: 0.74 },
  { step: 110, freq: N.Ds5, dur: 2, vel: 0.78 },

  // Bar 8 (E7/G# — gentle rise into Chorus)
  { step: 112, freq: N.E5, dur: 3, vel: 0.82 },
  { step: 115, freq: N.Fs5, dur: 3, vel: 0.86 },
  { step: 118, freq: N.Gs5, dur: 4, vel: 0.92, bell: true },
  { step: 122, freq: N.A5, dur: 3, vel: 0.92 },
  { step: 125, freq: N.B5, dur: 3, vel: 0.95, bell: true },

  // ── Chorus (Bars 9–16): Emotional, soaring & memorable ──
  // Bar 9 (Amaj7)
  { step: 128, freq: N.Gs5, dur: 4, vel: 0.95, bell: true },
  { step: 132, freq: N.Fs5, dur: 2, vel: 0.86 },
  { step: 134, freq: N.E5, dur: 4, vel: 0.88 },
  { step: 138, freq: N.B4, dur: 2, vel: 0.76 },
  { step: 140, freq: N.E5, dur: 2, vel: 0.82 },
  { step: 142, freq: N.Fs5, dur: 2, vel: 0.86 },

  // Bar 10 (Badd9)
  { step: 144, freq: N.Gs5, dur: 3, vel: 0.92, bell: true },
  { step: 147, freq: N.A5, dur: 3, vel: 0.94 },
  { step: 150, freq: N.Gs5, dur: 4, vel: 0.9 },
  { step: 154, freq: N.Fs5, dur: 2, vel: 0.84 },
  { step: 156, freq: N.E5, dur: 2, vel: 0.8 },
  { step: 158, freq: N.Ds5, dur: 2, vel: 0.76 },

  // Bar 11 (G#m7 — starry high B5 peak)
  { step: 160, freq: N.Fs5, dur: 3, vel: 0.88 },
  { step: 163, freq: N.Gs5, dur: 3, vel: 0.92 },
  { step: 166, freq: N.B5, dur: 6, vel: 0.98, bell: true },
  { step: 172, freq: N.A5, dur: 2, vel: 0.88 },
  { step: 174, freq: N.Gs5, dur: 2, vel: 0.86 },

  // Bar 12 (C#m9)
  { step: 176, freq: N.E5, dur: 8, vel: 0.9, bell: true },
  { step: 184, freq: N.Fs5, dur: 3, vel: 0.82 },
  { step: 187, freq: N.Gs5, dur: 3, vel: 0.86 },
  { step: 190, freq: N.E5, dur: 2, vel: 0.8 },

  // Bar 13 (F#m9)
  { step: 192, freq: N.A5, dur: 4, vel: 0.94, bell: true },
  { step: 196, freq: N.Gs5, dur: 2, vel: 0.86 },
  { step: 198, freq: N.Fs5, dur: 4, vel: 0.88 },
  { step: 202, freq: N.E5, dur: 2, vel: 0.8 },
  { step: 204, freq: N.Cs5, dur: 2, vel: 0.76 },
  { step: 206, freq: N.E5, dur: 2, vel: 0.8 },

  // Bar 14 (G#m7)
  { step: 208, freq: N.Fs5, dur: 3, vel: 0.88 },
  { step: 211, freq: N.Gs5, dur: 3, vel: 0.92 },
  { step: 214, freq: N.B5, dur: 4, vel: 0.96, bell: true },
  { step: 218, freq: N.Gs5, dur: 3, vel: 0.86 },
  { step: 221, freq: N.Fs5, dur: 3, vel: 0.82 },

  // Bar 15 (Amaj7 -> B7)
  { step: 224, freq: N.A5, dur: 3, vel: 0.92, bell: true },
  { step: 227, freq: N.Gs5, dur: 3, vel: 0.88 },
  { step: 230, freq: N.Fs5, dur: 2, vel: 0.84 },
  { step: 232, freq: N.E5, dur: 3, vel: 0.84 },
  { step: 235, freq: N.Fs5, dur: 3, vel: 0.88 },
  { step: 238, freq: N.Gs5, dur: 2, vel: 0.9 },

  // Bar 16 (Emaj7 — warm glowing resolution)
  { step: 240, freq: N.E5, dur: 10, vel: 0.9, bell: true },
  { step: 250, freq: N.Gs5, dur: 3, vel: 0.74, bell: true },
  { step: 253, freq: N.Fs5, dur: 3, vel: 0.7 },
];

const MELODY_BY_STEP = new Map<number, MelodyNote>();
for (const m of MELODY) MELODY_BY_STEP.set(m.step, m);

/* ── Track 02: "88" (Reborn OP 4 TV Size) — G♭ Major / E♭ Minor (65 bars) ── */

// 7th/6th Lo-Fi chord progression in Gb Major / Eb minor (65 bars TV Size)
const LOFI_CHORDS_65_BASE: readonly (readonly [number, number, number, number])[] = [
  // 1-8 (Intro / Riff)
  [46, 56, 61, 65], [46, 56, 61, 65], [44, 55, 60, 63], [44, 55, 60, 63],
  [42, 53, 58, 61], [42, 53, 58, 61], [44, 55, 60, 65], [44, 55, 60, 65],
  // 9-17
  [46, 56, 61, 65], [42, 53, 58, 63], [44, 55, 60, 65], [46, 56, 61, 65],
  [42, 53, 58, 63], [44, 55, 60, 65], [39, 51, 58, 63], [42, 53, 58, 63],
  [44, 55, 60, 65],
];

const LOFI_CHORDS_65: (readonly [number, number, number, number])[] = [
  ...LOFI_CHORDS_65_BASE,
];
while (LOFI_CHORDS_65.length < 65) {
  const chunkLen = Math.min(16, 65 - LOFI_CHORDS_65.length);
  LOFI_CHORDS_65.push(...LOFI_CHORDS_65.slice(0, chunkLen));
}

// Format: [bar_index_0based, beat_offset, midi_note, duration_beats, velocity]
const MELODY_88_TEMPLATE: readonly (readonly [number, number, number, number, number])[] = [
  [0, 1.0, 70, 1.5, 82], [0, 2.5, 68, 1.5, 78],
  [1, 0.0, 70, 1.5, 84], [1, 1.5, 68, 0.5, 76], [1, 2.0, 66, 2.0, 80],
  [2, 1.0, 68, 1.0, 78], [2, 2.0, 70, 1.5, 84], [2, 3.5, 68, 0.5, 76],
  [3, 0.0, 66, 1.0, 80], [3, 1.0, 68, 1.0, 78], [3, 2.0, 70, 1.5, 84], [3, 3.5, 68, 0.5, 76],
];

const TOTAL_STEPS_SKY = BARS.length * 16; // 16 bars * 16 steps = 256
const TOTAL_STEPS_88 = LOFI_CHORDS_65.length * 16; // 65 bars * 16 steps = 1040

interface Melody88Event {
  step: number;
  barIdx: number;
  beatInBar: number;
  midi: number;
  durBeats: number;
  vel: number;
}

const MELODY_88_BY_STEP = new Map<number, Melody88Event[]>();
for (const [barIdx, beat, midi, durBeats, vel] of MELODY_88_TEMPLATE) {
  const step = Math.round(barIdx * 16 + beat * 4) % TOTAL_STEPS_88;
  const list = MELODY_88_BY_STEP.get(step) ?? [];
  list.push({
    step,
    barIdx,
    beatInBar: beat,
    midi,
    durBeats,
    vel,
  });
  MELODY_88_BY_STEP.set(step, list);
}

/** Lightweight deterministic PRNG (seed 88) for organic Lo-Fi humanization */
function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RebornLofiEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;

  private timerId: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;
  private onPlayingChange: ((playing: boolean) => void) | null = null;
  private currentStep = 0;
  private nextStepTime = 0;
  private volume = 0.42;
  private muted = false;
  private mode: RebornAudioMode = "melody";
  private track: RebornTrackId = "sky";
  private rng = createSeededRng(88);

  private getStepSec(): number {
    const bpm = REBORN_TRACKS[this.track].bpm[this.mode];
    return 60 / bpm / 4;
  }

  private getTotalSteps(): number {
    return this.track === "88" ? TOTAL_STEPS_88 : TOTAL_STEPS_SKY;
  }

  private randRange(min: number, max: number): number {
    return min + this.rng() * (max - min);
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

    // Warm mastering tone shaper
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = "lowpass";
    masterFilter.frequency.value = this.mode === "melody" ? 9000 : 3400;
    masterFilter.Q.value = 0.5;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 24;
    compressor.ratio.value = 2.8;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.22;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.82;

    const dryBus = ctx.createGain();
    dryBus.gain.value = 0.88;

    // Stereo Studio Hall Reverb (makes Web Audio piano & bells sound genuinely lush!)
    const reverbBus = ctx.createGain();
    reverbBus.gain.value = 0.42;

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createStereoReverbIR(ctx, 2.2, 2.8);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = "lowpass";
    reverbFilter.frequency.value = 3200;

    dryBus.connect(masterFilter);
    reverbBus.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(masterFilter);

    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterGain = masterGain;
    this.dryBus = dryBus;
    this.reverbBus = reverbBus;
    this.masterFilter = masterFilter;
    this.analyser = analyser;
    this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.noiseBuffer = this.createNoiseBuffer(ctx, 1.5);

    return ctx;
  }

  /** Generates a silky stereo studio-hall impulse response with warm HF damping */
  private createStereoReverbIR(
    ctx: AudioContext,
    durationSec: number,
    decay: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const env = Math.pow(1 - progress, decay);
        const white = Math.random() * 2 - 1;
        // Progressive low-pass damping so tail stays silky warm
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env * 0.45;
      }
    }
    return buffer;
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

  private createCozyVinylBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 3.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let pink = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      pink = (pink + 0.025 * white) / 1.025;
      const dust = Math.random() < 0.00018 ? (Math.random() - 0.5) * 0.32 : 0;
      data[i] = pink * 0.22 + dust;
    }
    return buffer;
  }

  private startVinyl(ctx: AudioContext) {
    if (this.vinylSource || !this.dryBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.createCozyVinylBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1500;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = this.mode === "lofi" ? 0.038 : 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.dryBus);
    src.start();

    this.vinylSource = src;
    this.vinylGain = gain;
  }

  private stopVinyl() {
    if (!this.vinylSource) return;
    try {
      this.vinylSource.stop();
      this.vinylSource.disconnect();
    } catch {
      // ignore
    }
    this.vinylSource = null;
    this.vinylGain = null;
  }

  private applyEffectiveGain() {
    if (!this.ctx || !this.masterGain) return;
    const target =
      this.isPlaying && !this.muted ? Math.max(0.0001, this.volume) : 0.0001;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.055);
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
    this.nextStepTime = ctx.currentTime + 0.05;
    this.startVinyl(ctx);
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
    this.stopVinyl();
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
          mode === "melody" ? 9000 : 3400,
          this.ctx.currentTime,
          0.14
        );
      }
      if (this.vinylGain) {
        this.vinylGain.gain.setTargetAtTime(
          mode === "lofi" ? 0.038 : 0.0001,
          this.ctx.currentTime,
          0.14
        );
      }
    }
  }

  public setTrack(track: RebornTrackId): void {
    if (this.track === track) return;
    this.track = track;
    this.currentStep = 0;
    this.rng = createSeededRng(88);
    if (this.isPlaying && this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }
  }

  public getTrack(): RebornTrackId {
    return this.track;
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
    const usableBins = Math.min(this.freqData.length, 22);
    const step = usableBins / barCount;
    let sum = 0;

    for (let i = 0; i < barCount; i++) {
      const startIdx = Math.floor(i * step);
      const endIdx = Math.max(startIdx + 1, Math.floor((i + 1) * step));
      let acc = 0;
      for (let b = startIdx; b < endIdx; b++) {
        acc += this.freqData[b] ?? 0;
      }
      const norm = Math.min(1, acc / ((endIdx - startIdx) * 180));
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
    this.dryBus = null;
    this.reverbBus = null;
    this.masterFilter = null;
    this.analyser = null;
    this.freqData = null;
  }

  private scheduler() {
    if (!this.ctx || !this.isPlaying) return;
    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const stepSec = this.getStepSec();
      const totalSteps = this.getTotalSteps();
      this.scheduleStep(this.currentStep, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.currentStep = (this.currentStep + 1) % totalSteps;
    }
  }

  private scheduleStep(step: number, time: number, stepSec: number) {
    if (!this.ctx || !this.dryBus) return;

    if (this.track === "88") {
      this.scheduleStep88(step, time, stepSec);
      return;
    }

    const barIdx = Math.floor(step / 16);
    const stepInBar = step % 16;
    const isChorus = barIdx >= 8;
    const bar = BARS[barIdx];
    const active =
      stepInBar >= 8 && bar.secondHalf ? bar.secondHalf : bar;

    if (this.mode === "melody") {
      // ── MELODY MODE: Lush Anime Felt Piano + Crystal Music-Box ──

      // Flowing left-hand broken piano arpeggio on every 8th note
      if (stepInBar % 2 === 0) {
        const arpIdx = stepInBar / 2;
        const arpFreq = bar.arp[arpIdx];
        if (arpFreq) {
          const isRoot = arpIdx === 0 || arpIdx === 4;
          const vel = isRoot ? 0.52 : 0.34;
          // Gentle human micro-timing feel (+4ms on soft inner notes)
          const humanize = isRoot ? 0 : 0.004;
          this.playFeltPianoNote(
            arpFreq,
            stepSec * (isRoot ? 7.5 : 5.5),
            vel * (isChorus ? 1.08 : 0.96),
            -0.22, // slightly left like a real grand piano
            time + humanize
          );
        }
      }

      // Soft warm cello-like pad on Chorus bar downbeats
      if (isChorus && stepInBar === 0) {
        this.playWarmStringPad(bar.voicing, stepSec * 16, time);
      }

      // Singing right-hand piano + optional music-box sparkle
      const mel = MELODY_BY_STEP.get(step);
      if (mel) {
        const noteDur = Math.max(mel.dur * stepSec, 0.55);
        this.playFeltPianoNote(
          mel.freq,
          noteDur + 0.5,
          (mel.vel ?? 0.85) * 0.95,
          0.16, // slightly right
          time
        );
        if (mel.bell || isChorus) {
          this.playMusicBoxNote(
            mel.freq,
            (mel.vel ?? 0.85) * (mel.bell ? 0.55 : 0.32),
            0.24,
            time + 0.006
          );
        }
      }
    } else {
      // ── LO-FI MODE: Cozy Rhodes Chords + Mellow Melody + Soft Beat ──
      const swing = step % 2 === 1 ? 0.015 : 0;
      const t = time + swing;

      // Warm Rhodes chord on beat 1 (and split chord on beat 3)
      if (stepInBar === 0 || (stepInBar === 8 && bar.secondHalf)) {
        const durSteps = bar.secondHalf ? 8 : 16;
        this.playRhodesChord(active.voicing, durSteps * stepSec, time);
        this.playRoundSubBass(active.bass, durSteps * stepSec, time);
      } else if (stepInBar === 10 && !bar.secondHalf) {
        // Gentle syncopated lo-fi bass bounce
        this.playRoundSubBass(active.bass, stepSec * 5.5, t, 0.12);
      }

      // Cozy dreamy melody on Rhodes/Music-Box hybrid
      const mel = MELODY_BY_STEP.get(step);
      if (mel) {
        this.playFeltPianoNote(
          mel.freq,
          mel.dur * stepSec + 0.45,
          (mel.vel ?? 0.82) * 0.72,
          0.12,
          t
        );
        if (mel.bell) {
          this.playMusicBoxNote(mel.freq, (mel.vel ?? 0.8) * 0.38, -0.18, t + 0.008);
        }
      }

      // Soft pillowy Lo-Fi beat (never harsh!)
      if (stepInBar === 0 || stepInBar === 10) {
        this.playPillowKick(time, stepInBar === 0 ? 0.29 : 0.2);
      } else if (stepInBar === 7 && barIdx % 2 === 1) {
        this.playPillowKick(t, 0.13);
      }

      if (stepInBar === 4 || stepInBar === 12) {
        this.playWarmRimClick(time);
      }

      if (stepInBar % 2 === 0) {
        const hatAccent = stepInBar % 4 === 2 ? 0.024 : 0.013;
        this.playSoftShaker(t, hatAccent);
      }
    }
  }

  /** Scheduler for Track 02 ("88" TV Size in Gb Major: Felt & Music Box 108 BPM / Lo-Fi 90 BPM) */
  private scheduleStep88(step: number, time: number, stepSec: number) {
    if (step === 0) {
      this.rng = createSeededRng(88);
    }

    const barIdx = Math.floor(step / 16);
    const stepInBar = step % 16;
    const beatSec = stepSec * 4;
    const chord = LOFI_CHORDS_65[barIdx];
    const melEvents = MELODY_88_BY_STEP.get(step);

    if (this.mode === "melody") {
      // ── 88 TV Felt Piano & Music Box Version (108 BPM) ──
      const fade = Math.max(0.25, 1.0 - Math.max(0, barIdx - 60) * 0.18);

      // Track 0: Felt Piano Accompaniment (gentle slow arpeggio roll)
      if (stepInBar === 0) {
        const midiVel = Math.max(1, Math.floor(48 * fade));
        const vel = (midiVel / 48) * 0.42;
        chord.forEach((midi, i) => {
          const freq = midiToFreq(midi);
          const noteTime = time + i * 0.05 * beatSec;
          const pan = -0.26 + i * 0.14;
          this.playFeltPianoNote(freq, 3.8 * beatSec, vel, pan, noteTime);
        });
      }

      // Soft harmony accent halfway through the bar (chord[2] at beat 2.0)
      if (stepInBar === 8) {
        const midiVel = Math.max(1, Math.floor(38 * fade));
        const vel = (midiVel / 38) * 0.34;
        const accentFreq = midiToFreq(chord[2]);
        this.playFeltPianoNote(accentFreq, 1.6 * beatSec, vel, -0.04, time);
      }

      // Track 1: Crystal Music Box lead (+1 octave, capped <= MIDI 96)
      if (melEvents) {
        for (const mel of melEvents) {
          const melFade = Math.max(0.25, 1.0 - Math.max(0, mel.barIdx - 60) * 0.18);
          let highMidi = mel.midi + 12;
          if (highMidi > 96) highMidi -= 12;
          const highFreq = midiToFreq(highMidi);
          const durSec = Math.min(mel.durBeats * 1.15, 3.5) * beatSec;
          const midiVel = Math.max(1, Math.floor(mel.vel * 0.92 * melFade));
          const vel = midiVel / 88;
          this.playCrystalMusicBoxLead(highFreq, durSec, vel, 0.14, time);
        }
      }
    } else {
      // ── 88 TV Lo-Fi Version (90 BPM: Rhodes Chords + EP Melody + Fade-out) ──
      const fade = Math.max(0.35, 1.0 - Math.max(0, barIdx - 60) * 0.15);

      // Track 0: Lo-Fi Rhodes Chords with lazy strum, humanize jitter & outro fade
      if (stepInBar === 0) {
        chord.forEach((midi, i) => {
          const freq = midiToFreq(midi);
          const jitter = this.randRange(-0.02, 0.03) * beatSec;
          const noteTime = Math.max(time, time + i * 0.06 * beatSec + jitter);
          const midiVel = Math.max(
            1,
            Math.floor((54 + i * 3 + this.randRange(-4, 4)) * fade)
          );
          const vel = midiVel / 102;
          const pan = -0.26 + i * 0.16;
          this.playRhodesNote(freq, 3.85 * beatSec, vel, pan, noteTime, i);
        });
        // Warm sub-bass reinforcement on chord root
        this.playRoundSubBass(
          midiToFreq(chord[0]),
          3.85 * beatSec,
          time,
          0.11 * fade
        );
      }

      // Track 1: Lo-Fi Electric Piano Melody with 8th-note swing & humanization
      if (melEvents) {
        for (const mel of melEvents) {
          const swing = mel.beatInBar % 1.0 >= 0.5 ? 0.04 * beatSec : 0;
          const human = this.randRange(-0.015, 0.02) * beatSec;
          const noteTime = Math.max(time, time + swing + human);
          const durSec = mel.durBeats * 0.88 * beatSec;
          const vel = mel.vel / 96;
          this.playElectricPianoNote(
            midiToFreq(mel.midi),
            durSec,
            vel,
            0.12,
            noteTime
          );
        }
      }

      // Soft pillowy Lo-Fi beat (fades gently with outro bars 61-64)
      const swingDrum = step % 2 === 1 ? 0.015 : 0;
      const t = time + swingDrum;

      if (stepInBar === 0 || stepInBar === 10) {
        this.playPillowKick(time, (stepInBar === 0 ? 0.24 : 0.16) * fade);
      } else if (stepInBar === 7 && barIdx % 2 === 1) {
        this.playPillowKick(t, 0.11 * fade);
      }

      if (stepInBar === 4 || stepInBar === 12) {
        this.playWarmRimClick(time);
      }

      if (stepInBar % 2 === 0) {
        const hatAccent = (stepInBar % 4 === 2 ? 0.02 : 0.011) * fade;
        this.playSoftShaker(t, hatAccent);
      }
    }
  }

  /* ── Acoustic-Grade Pure Sine Additive Voices ── */

  /** Warm Anime Felt Piano (additive sine harmonics — zero harsh buzz!) */
  private playFeltPianoNote(
    freq: number,
    duration: number,
    vel: number,
    pan: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    // Harmonic 1: Pure warm fundamental
    const h1 = ctx.createOscillator();
    h1.type = "sine";
    h1.frequency.setValueAtTime(freq, time);

    const g1 = ctx.createGain();
    const peak = 0.155 * vel;
    const stopAt = time + Math.min(duration + 0.4, 3.6);
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(peak, time + 0.009);
    g1.gain.exponentialRampToValueAtTime(peak * 0.48, time + 0.24);
    g1.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    // Harmonic 2: Warm octave body (decays faster like a real felt hammer)
    const h2 = ctx.createOscillator();
    h2.type = "sine";
    h2.frequency.setValueAtTime(freq * 2, time);
    h2.detune.setValueAtTime(1.5, time);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(peak * 0.28, time + 0.007);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(duration * 0.65, 0.95));

    // Harmonic 3: Subtle wood resonance shimmer
    const h3 = ctx.createOscillator();
    h3.type = "sine";
    h3.frequency.setValueAtTime(freq * 3, time);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.0001, time);
    g3.gain.linearRampToValueAtTime(peak * 0.075, time + 0.005);
    g3.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);

    h1.connect(g1);
    h2.connect(g2);
    h3.connect(g3);
    g1.connect(panner);
    g2.connect(panner);
    g3.connect(panner);

    panner.connect(dry);
    if (rev) panner.connect(rev);

    h1.start(time);
    h2.start(time);
    h3.start(time);
    h1.stop(stopAt + 0.04);
    h2.stop(stopAt + 0.04);
    h3.stop(time + 0.34);
  }

  /** Delicate Crystal Music-Box chime for starry anime shimmer */
  private playMusicBoxNote(
    freq: number,
    vel: number,
    pan: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 2, time); // crystalline upper octave

    const chime = ctx.createOscillator();
    chime.type = "sine";
    chime.frequency.setValueAtTime(freq * 4, time);

    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.018 * vel, time);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    const env = ctx.createGain();
    const peak = 0.068 * vel;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.005);
    env.gain.exponentialRampToValueAtTime(peak * 0.28, time + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);

    osc.connect(env);
    chime.connect(chimeGain);
    chimeGain.connect(env);
    env.connect(panner);

    panner.connect(dry);
    if (rev) panner.connect(rev);

    osc.start(time);
    chime.start(time);
    osc.stop(time + 1.4);
    chime.stop(time + 0.2);
  }

  /** Solo Crystal Music-Box lead at exact target pitch (for "88" Felt & Music Box ver.) */
  private playCrystalMusicBoxLead(
    freq: number,
    duration: number,
    vel: number,
    pan: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    const ringDur = Math.max(duration + 0.45, 1.15);
    const highSoften = freq > 1200 ? 0.55 : 1;

    // Pure crystalline fundamental
    const body = ctx.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(freq, time);

    // Delicate octave sparkle
    const overtone = ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, time);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.026 * vel * highSoften, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    // Tiny metallic comb tine plink
    const tine = ctx.createOscillator();
    tine.type = "sine";
    tine.frequency.setValueAtTime(freq * 3.01, time);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.012 * vel * highSoften, time);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);

    const env = ctx.createGain();
    const peak = 0.112 * vel * (freq > 1400 ? 0.85 : 1);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.004);
    env.gain.exponentialRampToValueAtTime(peak * 0.4, time + Math.min(duration * 0.45, 0.38));
    env.gain.exponentialRampToValueAtTime(0.0001, time + ringDur);

    body.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    tine.connect(tineGain);
    tineGain.connect(env);
    env.connect(panner);

    panner.connect(dry);
    if (rev) panner.connect(rev);

    body.start(time);
    overtone.start(time);
    tine.start(time);
    body.stop(time + ringDur + 0.05);
    overtone.stop(time + 0.4);
    tine.stop(time + 0.12);
  }

  /** Warm Lo-Fi Electric Piano (EP) melody voice with glassy bell attack */
  private playElectricPianoNote(
    freq: number,
    duration: number,
    vel: number,
    pan: number,
    time: number
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    // Subtle chorus warmth
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(5.5, time);

    // EP glassy tine harmonic (2nd + 3rd)
    const tine = ctx.createOscillator();
    tine.type = "sine";
    tine.frequency.setValueAtTime(freq * 2, time);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.042 * vel, time);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);

    const bell = ctx.createOscillator();
    bell.type = "sine";
    bell.frequency.setValueAtTime(freq * 3, time);
    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.015 * vel, time);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

    const env = ctx.createGain();
    const peak = 0.088 * vel;
    const stopAt = time + Math.min(duration + 0.35, 3.2);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.01);
    env.gain.exponentialRampToValueAtTime(peak * 0.52, time + Math.min(duration * 0.5, 0.32));
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc.connect(env);
    osc2.connect(env);
    tine.connect(tineGain);
    tineGain.connect(env);
    bell.connect(bellGain);
    bellGain.connect(env);
    env.connect(panner);

    panner.connect(dry);
    if (rev) panner.connect(rev);

    osc.start(time);
    osc2.start(time);
    tine.start(time);
    bell.start(time);
    osc.stop(stopAt + 0.04);
    osc2.stop(stopAt + 0.04);
    tine.stop(time + 0.32);
    bell.stop(time + 0.16);
  }

  /** Ultra-gentle warm string pad behind the Melody Chorus */
  private playWarmStringPad(freqs: number[], duration: number, time: number) {
    const ctx = this.ctx!;
    const rev = this.reverbBus ?? this.dryBus!;

    freqs.slice(0, 3).forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((idx - 1) * 4, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.032, time + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.35);

      osc.connect(gain);
      gain.connect(rev);

      osc.start(time);
      osc.stop(time + duration + 0.4);
    });
  }

  /** Single warm detuned Lo-Fi Rhodes voice with gentle vinyl tape wobble */
  private playRhodesNote(
    freq: number,
    duration: number,
    vel: number,
    pan: number,
    start: number,
    voiceIdx = 0
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    // Pure warm Rhodes body (sine + gentle 2nd harmonic)
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    osc.detune.setValueAtTime((voiceIdx - 1.5) * 4.5, start);

    // Slow subtle vinyl tape pitch wobble
    const wobble = ctx.createOscillator();
    wobble.type = "sine";
    wobble.frequency.value = 0.65;
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 3.2;
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(osc.detune);

    const tine = ctx.createOscillator();
    tine.type = "sine";
    tine.frequency.setValueAtTime(freq * 2, start);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.018 * vel, start);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

    const gain = ctx.createGain();
    const peak = 0.072 * vel;
    const stopAt = start + duration + 0.25;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.032);
    gain.gain.exponentialRampToValueAtTime(peak * 0.55, start + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc.connect(gain);
    tine.connect(tineGain);
    tineGain.connect(gain);
    gain.connect(panner);

    panner.connect(dry);
    if (rev) panner.connect(rev);

    osc.start(start);
    tine.start(start);
    wobble.start(start);
    osc.stop(stopAt + 0.04);
    tine.stop(start + 0.28);
    wobble.stop(stopAt + 0.04);
  }

  /** Cozy Detuned Lo-Fi Rhodes Electric Piano Chord with gentle tape warmth */
  private playRhodesChord(freqs: number[], duration: number, time: number) {
    freqs.forEach((freq, idx) => {
      const start = time + idx * 0.018; // human lazy lo-fi strum
      const pan = -0.25 + idx * 0.16;
      this.playRhodesNote(freq, duration, 0.95, pan, start, idx);
    });
  }

  /** Deep round cozy sub bass for Lo-Fi mode */
  private playRoundSubBass(
    freq: number,
    duration: number,
    time: number,
    level = 0.18
  ) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(level * 0.65, time + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);

    osc.connect(gain);
    gain.connect(dry);
    osc.start(time);
    osc.stop(time + duration + 0.12);
  }

  /* ── Cozy Muffled Lo-Fi Percussion (Zero harsh noise!) ── */

  private playPillowKick(time: number, level: number) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.095);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  /** Warm wooden rim-tap + soft brush (signature cozy lo-fi snare) */
  private playWarmRimClick(time: number) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    const rev = this.reverbBus;

    const rim = ctx.createOscillator();
    rim.type = "triangle";
    rim.frequency.setValueAtTime(430, time);
    rim.frequency.exponentialRampToValueAtTime(210, time + 0.035);

    const rimFilter = ctx.createBiquadFilter();
    rimFilter.type = "bandpass";
    rimFilter.frequency.value = 620;
    rimFilter.Q.value = 2.0;

    const rimGain = ctx.createGain();
    rimGain.gain.setValueAtTime(0.0001, time);
    rimGain.gain.linearRampToValueAtTime(0.075, time + 0.004);
    rimGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    rim.connect(rimFilter);
    rimFilter.connect(rimGain);
    rimGain.connect(dry);
    if (rev) rimGain.connect(rev);
    rim.start(time);
    rim.stop(time + 0.08);

    if (this.noiseBuffer) {
      const brush = ctx.createBufferSource();
      brush.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1450;
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.038, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

      brush.connect(filter);
      filter.connect(gain);
      gain.connect(dry);
      brush.start(time);
      brush.stop(time + 0.13);
    }
  }

  private playSoftShaker(time: number, level: number) {
    const ctx = this.ctx!;
    const dry = this.dryBus!;
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 5200;
    filter.Q.value = 1.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    src.start(time);
    src.stop(time + 0.07);
  }
}
