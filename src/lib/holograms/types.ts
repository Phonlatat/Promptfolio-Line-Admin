export type HologramId = "naruto" | "reborn" | "manutd" | "eagles" | "dnd";

export interface HologramMeta {
  id: HologramId;
  label: string;
  file: string;
  auraRgb: [number, number, number];
  rippleRgb: [number, number, number];
  skinCat?: number;
  priorityCats: number[];
}

export const HOLOGRAM_POINT_COUNT = 7200;

export const HOLOGRAM_SHAPES: HologramMeta[] = [
  {
    id: "naruto",
    label: "Naruto",
    file: "naruto_rasengan.ascii",
    auraRgb: [14, 165, 233], // Rasengan cyan glow
    rippleRgb: [2, 132, 199], // Rasengan chakra wave
    skinCat: 6,
    priorityCats: [5, 7, 0],
  },
  {
    id: "reborn",
    label: "Reborn",
    file: "reborn_tsuna.ascii",
    auraRgb: [234, 88, 12], // Dying Will Sky Flame glow
    rippleRgb: [234, 88, 12],
    skinCat: 6,
    priorityCats: [4, 3, 0],
  },
  {
    id: "manutd",
    label: "Man Utd",
    file: "man_utd.ascii",
    auraRgb: [220, 38, 38], // United crimson aura
    rippleRgb: [217, 119, 6], // Royal gold ripple
    priorityCats: [0, 5],
  },
  {
    id: "eagles",
    label: "Eagles",
    file: "philly_eagles.ascii",
    auraRgb: [0, 76, 84], // Midnight Green aura
    rippleRgb: [15, 118, 110],
    priorityCats: [6, 1, 2, 0],
  },
  {
    id: "dnd",
    label: "D&D",
    file: "dnd_dragon.ascii",
    auraRgb: [185, 28, 28], // Crimson dragon aura
    rippleRgb: [217, 119, 6], // Arcane gold ripple
    priorityCats: [0, 4, 3],
  },
];

// Each hologram has 8 warm-minimal harmonized RGBA ramps: [r, g, b, aMin, aMax]
export const HOLOGRAM_BASE_COLORS: Record<
  HologramId,
  [number, number, number, number, number][]
> = {
  naruto: [
    [28, 25, 23, 0.78, 1.0], // 0: Espresso ink (outlines, whiskers, Konoha leaf)
    [44, 39, 36, 0.68, 0.96], // 1: Black Shippuden jacket & headband cloth
    [217, 119, 6, 0.74, 1.0], // 2: Spiky golden hair
    [234, 88, 12, 0.78, 1.0], // 3: Shippuden burnt orange jacket
    [92, 102, 112, 0.42, 0.90], // 4: Konoha steel plate & zipper
    [2, 132, 199, 0.88, 1.0], // 5: Sapphire blue eyes
    [176, 125, 91, 0.28, 0.48], // 6: Airy warm skin shading
    [14, 165, 233, 0.72, 1.0], // 7: Luminous cyan-blue Rasengan vortex
  ],
  reborn: [
    [28, 25, 23, 0.78, 1.0], // 0: Espresso ink outlines
    [41, 37, 36, 0.70, 0.96], // 1: Black Vongola suit & tie
    [124, 74, 39, 0.72, 0.98], // 2: Spiky chestnut-brown hair
    [234, 88, 12, 0.80, 1.0], // 3: Blazing Dying Will orange flame
    [245, 158, 11, 0.84, 1.0], // 4: Golden flame core & glowing eyes
    [92, 102, 112, 0.48, 0.92], // 5: Armored metallic X-Gloves & shirt
    [181, 133, 99, 0.28, 0.48], // 6: Airy warm skin shading
    [249, 115, 22, 0.34, 0.84], // 7: Rising Sky Flame embers
  ],
  manutd: [
    [28, 25, 23, 0.80, 1.0], // 0: Bold lettering & football panels
    [185, 28, 28, 0.78, 1.0], // 1: Deep crimson shield
    [220, 38, 38, 0.82, 1.0], // 2: Vivid United Red Devil
    [217, 119, 6, 0.76, 1.0], // 3: Royal gold banners & frame
    [180, 83, 9, 0.74, 0.98], // 4: Shaded antique gold trim
    [87, 83, 78, 0.35, 0.72], // 5: Crisp contour highlight
    [245, 158, 11, 0.78, 1.0], // 6: Bright gold ship highlight
    [220, 38, 38, 0.24, 0.62], // 7: Orbiting crimson aura ring
  ],
  eagles: [
    [28, 25, 23, 0.80, 1.0], // 0: Bold black outlines & brow
    [0, 76, 84, 0.84, 1.0], // 1: Iconic Eagles Midnight Green
    [15, 118, 110, 0.82, 1.0], // 2: Teal Midnight Green highlight
    [71, 85, 105, 0.68, 0.96], // 3: Cool metallic silver-slate beak
    [100, 116, 139, 0.54, 0.88], // 4: Light silver feather shading
    [148, 163, 184, 0.30, 0.56], // 5: Crisp airy white-silver head feathers
    [2, 132, 199, 0.90, 1.0], // 6: Fierce eagle eye glint
    [15, 118, 110, 0.26, 0.64], // 7: Sweeping Midnight Green wind lines
  ],
  dnd: [
    [28, 25, 23, 0.82, 1.0], // 0: Bold outlines & "20" numerals
    [153, 27, 27, 0.78, 1.0], // 1: Deep crimson wing shadow
    [220, 38, 38, 0.80, 1.0], // 2: Fierce dragon crimson scales
    [217, 119, 6, 0.78, 1.0], // 3: Antique gold horns & spines
    [234, 88, 12, 0.82, 1.0], // 4: Dragon fire breath flame
    [71, 85, 105, 0.62, 0.94], // 5: Shaded steel D20 facets
    [100, 116, 139, 0.42, 0.78], // 6: Lit silver D20 facets
    [217, 119, 6, 0.26, 0.66], // 7: Arcane gold orbiting embers
  ],
};

export interface DecodedHologramMesh {
  id: HologramId;
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  cat: Uint8Array;
  ink: Float32Array;
  effectStart: number;
}

export function decodePackedHologram(
  id: HologramId,
  packedB64: string,
  effectStart: number
): DecodedHologramMesh {
  const pos = new Float32Array(HOLOGRAM_POINT_COUNT * 3);
  const nor = new Float32Array(HOLOGRAM_POINT_COUNT * 3);
  const uv = new Float32Array(HOLOGRAM_POINT_COUNT);
  const cat = new Uint8Array(HOLOGRAM_POINT_COUNT);
  const ink = new Float32Array(HOLOGRAM_POINT_COUNT);

  const rawStr = atob(packedB64);

  for (let i = 0; i < HOLOGRAM_POINT_COUNT; i++) {
    const o = i * 7;
    const b0 = rawStr.charCodeAt(o);
    const b1 = rawStr.charCodeAt(o + 1);
    const b2 = rawStr.charCodeAt(o + 2);
    const b3 = rawStr.charCodeAt(o + 3);
    const b4 = rawStr.charCodeAt(o + 4);
    const b5 = rawStr.charCodeAt(o + 5);
    const meta = rawStr.charCodeAt(o + 6);

    const x = (b0 > 127 ? b0 - 256 : b0) / 68;
    const y = (b1 > 127 ? b1 - 256 : b1) / 68;
    const z = (b2 > 127 ? b2 - 256 : b2) / 105;
    const nx = (b3 > 127 ? b3 - 256 : b3) / 120;
    const ny = (b4 > 127 ? b4 - 256 : b4) / 120;
    const nz = (b5 > 127 ? b5 - 256 : b5) / 120;

    const i3 = i * 3;
    pos[i3] = x;
    pos[i3 + 1] = y;
    pos[i3 + 2] = z;

    nor[i3] = nx;
    nor[i3 + 1] = ny;
    nor[i3 + 2] = nz;

    uv[i] = x * 3.2 + y * 4.5 + (i % 7) * 0.25;
    cat[i] = (meta >> 5) & 7;
    ink[i] = (meta & 31) / 31;
  }

  return { id, pos, nor, uv, cat, ink, effectStart };
}

export function buildPalettes(): Record<HologramId, string[][]> {
  const out = {} as Record<HologramId, string[][]>;
  for (const shape of HOLOGRAM_SHAPES) {
    out[shape.id] = HOLOGRAM_BASE_COLORS[shape.id].map(
      ([r, g, b, aMin, aMax]) => {
        const ramp: string[] = [];
        for (let k = 0; k < 16; k++) {
          const t = k / 15;
          const shade = 0.84 + t * 0.2;
          const cr = Math.min(255, Math.round(r * shade));
          const cg = Math.min(255, Math.round(g * shade));
          const cb = Math.min(255, Math.round(b * shade));
          const ca = (aMin + t * (aMax - aMin)).toFixed(2);
          ramp.push(`rgba(${cr},${cg},${cb},${ca})`);
        }
        return ramp;
      }
    );
  }
  return out;
}

export function buildRipplePalettes(): Record<HologramId, string[]> {
  const out = {} as Record<HologramId, string[]>;
  for (const shape of HOLOGRAM_SHAPES) {
    const [r, g, b] = shape.rippleRgb;
    const ramp: string[] = [];
    for (let k = 0; k < 16; k++) {
      const t = k / 15;
      const shade = 0.88 + t * 0.16;
      const cr = Math.min(255, Math.round(r * shade));
      const cg = Math.min(255, Math.round(g * shade));
      const cb = Math.min(255, Math.round(b * shade));
      ramp.push(`rgba(${cr},${cg},${cb},${(0.62 + t * 0.38).toFixed(2)})`);
    }
    out[shape.id] = ramp;
  }
  return out;
}
