"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLang } from "@/components/LanguageProvider";

type ShapeMode = "knot" | "globe" | "tesseract" | "helix";

interface ShapeMeta {
  id: ShapeMode;
  label: string;
  file: string;
}

const SHAPES: ShapeMeta[] = [
  { id: "knot", label: "Torus Knot", file: "torus_knot.ascii" },
  { id: "globe", label: "Globe", file: "geo_orbit.ascii" },
  { id: "tesseract", label: "Tesseract", file: "hypercube_4d.ascii" },
  { id: "helix", label: "Helix", file: "code_helix.ascii" },
];

// Clean editorial monospace density bands: light ink -> deep espresso ink
const BAND_CHARS = [
  ".·:`'",
  ",-~:;",
  "=+*<>",
  "01/\\{}",
  "#$%@&W",
];

const POINT_COUNT = 4800;

interface ShapeBuffer {
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
}

function createEmptyBuffer(): ShapeBuffer {
  return {
    pos: new Float32Array(POINT_COUNT * 3),
    nor: new Float32Array(POINT_COUNT * 3),
    uv: new Float32Array(POINT_COUNT),
  };
}

function generateTorusKnot(): ShapeBuffer {
  const buf = createEmptyBuffer();
  const { pos, nor, uv } = buf;

  const uSteps = 200;
  const vSteps = 24;
  const p = 2;
  const q = 3;
  const tubeR = 0.27;

  const getCenter = (t: number, out: [number, number, number]) => {
    const r = 0.72 + 0.28 * Math.cos(q * t);
    out[0] = r * Math.cos(p * t);
    out[1] = r * Math.sin(p * t);
    out[2] = 0.38 * Math.sin(q * t);
  };

  const c: [number, number, number] = [0, 0, 0];
  const cPrev: [number, number, number] = [0, 0, 0];
  const cNext: [number, number, number] = [0, 0, 0];
  const eps = 0.004;

  let idx = 0;
  for (let i = 0; i < uSteps; i++) {
    const u = (i / uSteps) * Math.PI * 2;
    getCenter(u, c);
    getCenter(u - eps, cPrev);
    getCenter(u + eps, cNext);

    let tx = cNext[0] - cPrev[0];
    let ty = cNext[1] - cPrev[1];
    let tz = cNext[2] - cPrev[2];
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    let ax = cNext[0] - 2 * c[0] + cPrev[0];
    let ay = cNext[1] - 2 * c[1] + cPrev[1];
    let az = cNext[2] - 2 * c[2] + cPrev[2];

    const dotAT = ax * tx + ay * ty + az * tz;
    ax -= dotAT * tx;
    ay -= dotAT * ty;
    az -= dotAT * tz;

    let nLen = Math.hypot(ax, ay, az);
    if (nLen < 1e-6) {
      ax = Math.abs(tz) < 0.9 ? 0 : 1;
      ay = 0;
      az = Math.abs(tz) < 0.9 ? 1 : 0;
      const d = ax * tx + ay * ty + az * tz;
      ax -= d * tx;
      ay -= d * ty;
      az -= d * tz;
      nLen = Math.hypot(ax, ay, az) || 1;
    }
    const nx = ax / nLen;
    const ny = ay / nLen;
    const nz = az / nLen;

    const bx = ty * nz - tz * ny;
    const by = tz * nx - tx * nz;
    const bz = tx * ny - ty * nx;

    for (let j = 0; j < vSteps; j++) {
      const v = (j / vSteps) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);

      const dirX = cv * nx + sv * bx;
      const dirY = cv * ny + sv * by;
      const dirZ = cv * nz + sv * bz;

      const i3 = idx * 3;
      pos[i3] = c[0] + dirX * tubeR;
      pos[i3 + 1] = c[1] + dirY * tubeR;
      pos[i3 + 2] = c[2] + dirZ * tubeR;

      nor[i3] = dirX;
      nor[i3 + 1] = dirY;
      nor[i3 + 2] = dirZ;

      uv[idx] = (i / uSteps) * 18 + (j / vSteps) * 2;
      idx++;
    }
  }

  return buf;
}

function generateCyberGlobe(): ShapeBuffer {
  const buf = createEmptyBuffer();
  const { pos, nor, uv } = buf;

  const sphereCount = 3400;
  const ring1Count = 750;
  const ring2Count = POINT_COUNT - sphereCount - ring1Count;

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const sphereR = 0.86;

  for (let i = 0; i < sphereCount; i++) {
    const y = 1 - (i / (sphereCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const i3 = i * 3;
    pos[i3] = x * sphereR;
    pos[i3 + 1] = y * sphereR;
    pos[i3 + 2] = z * sphereR;

    nor[i3] = x;
    nor[i3 + 1] = y;
    nor[i3 + 2] = z;

    uv[i] = y * 6 + ((theta % (Math.PI * 2)) / (Math.PI * 2)) * 8;
  }

  for (let i = 0; i < ring1Count; i++) {
    const idx = sphereCount + i;
    const t = (i / ring1Count) * Math.PI * 2;
    const band = ((i % 3) - 1) * 0.042;
    const rad = 1.24 + band;
    const cx = Math.cos(t) * rad;
    const cz = Math.sin(t) * rad;

    const tilt = 0.38;
    const i3 = idx * 3;
    pos[i3] = cx;
    pos[i3 + 1] = -cz * Math.sin(tilt);
    pos[i3 + 2] = cz * Math.cos(tilt);

    nor[i3] = Math.cos(t) * 0.7;
    nor[i3 + 1] = 0.65;
    nor[i3 + 2] = Math.sin(t) * 0.7;

    uv[idx] = (i / ring1Count) * 24;
  }

  for (let i = 0; i < ring2Count; i++) {
    const idx = sphereCount + ring1Count + i;
    const t = (i / ring2Count) * Math.PI * 2;
    const rad = 1.32 + ((i % 2) - 0.5) * 0.032;
    const cx = Math.cos(t) * rad;
    const cz = Math.sin(t) * rad;

    const i3 = idx * 3;
    pos[i3] = cx * 0.62;
    pos[i3 + 1] = cx * 0.78;
    pos[i3 + 2] = cz;

    nor[i3] = 0.55;
    nor[i3 + 1] = Math.cos(t) * 0.7;
    nor[i3 + 2] = Math.sin(t) * 0.7;

    uv[idx] = (i / ring2Count) * 20 + 5;
  }

  return buf;
}

const TESSERACT_VERTS: [number, number, number, number][] = [];
for (let i = 0; i < 16; i++) {
  TESSERACT_VERTS.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]);
}
const TESSERACT_EDGES: [number, number][] = [];
for (let i = 0; i < 16; i++) {
  for (let bit = 0; bit < 4; bit++) {
    const j = i ^ (1 << bit);
    if (j > i) TESSERACT_EDGES.push([i, j]);
  }
}
const TESSERACT_PROJ = new Float32Array(16 * 3);

function updateTesseractInPlace(phase: number, out: ShapeBuffer) {
  const { pos, nor, uv } = out;
  const c1 = Math.cos(phase);
  const s1 = Math.sin(phase);
  const c2 = Math.cos(phase * 0.6);
  const s2 = Math.sin(phase * 0.6);

  for (let i = 0; i < 16; i++) {
    const [x, y, z, w] = TESSERACT_VERTS[i];
    const x1 = x * c1 - w * s1;
    const w1 = x * s1 + w * c1;
    const z1 = z * c2 - w1 * s2;
    const w2 = z * s2 + w1 * c2;

    const persp = 1.45 / (2.85 - w2);
    TESSERACT_PROJ[i * 3] = x1 * persp;
    TESSERACT_PROJ[i * 3 + 1] = y * persp;
    TESSERACT_PROJ[i * 3 + 2] = z1 * persp;
  }

  const ptsPerEdge = 150;
  let idx = 0;
  for (let e = 0; e < 32; e++) {
    const aIdx = TESSERACT_EDGES[e][0] * 3;
    const bIdx = TESSERACT_EDGES[e][1] * 3;
    const ax = TESSERACT_PROJ[aIdx];
    const ay = TESSERACT_PROJ[aIdx + 1];
    const az = TESSERACT_PROJ[aIdx + 2];
    const bx = TESSERACT_PROJ[bIdx];
    const by = TESSERACT_PROJ[bIdx + 1];
    const bz = TESSERACT_PROJ[bIdx + 2];

    for (let k = 0; k < ptsPerEdge; k++) {
      const t = k / (ptsPerEdge - 1);
      const ring = (k % 5) * ((Math.PI * 2) / 5);
      const thick = 0.032;

      const px = ax + (bx - ax) * t + Math.cos(ring) * thick;
      const py = ay + (by - ay) * t + Math.sin(ring) * thick;
      const pz = az + (bz - az) * t + Math.sin(ring + 1) * thick;
      const len = Math.hypot(px, py, pz) || 1;

      const i3 = idx * 3;
      pos[i3] = px;
      pos[i3 + 1] = py;
      pos[i3 + 2] = pz;

      nor[i3] = px / len;
      nor[i3 + 1] = py / len;
      nor[i3 + 2] = pz / len;

      uv[idx] = e * 0.7 + t * 10;
      idx++;
    }
  }
}

function generateCodeHelix(): ShapeBuffer {
  const buf = createEmptyBuffer();
  const { pos, nor, uv } = buf;

  const strandPts = 1760;
  const rungCount = 32;
  const ptsPerRung = 40;
  const turns = 2.25;
  const height = 2.05;
  const radius = 0.72;

  let idx = 0;
  for (let s = 0; s < 2; s++) {
    const phaseOffset = s * Math.PI;
    for (let i = 0; i < strandPts; i++) {
      const u = i / (strandPts - 1);
      const angle = u * turns * Math.PI * 2 + phaseOffset;
      const subAngle = (i % 10) * ((Math.PI * 2) / 10);
      const thick = 0.1;

      const cx = Math.cos(angle) * radius;
      const cy = (u - 0.5) * height;
      const cz = Math.sin(angle) * radius;

      const nx = Math.cos(subAngle) * Math.cos(angle);
      const ny = Math.sin(subAngle);
      const nz = Math.cos(subAngle) * Math.sin(angle);

      const i3 = idx * 3;
      pos[i3] = cx + nx * thick;
      pos[i3 + 1] = cy + ny * thick;
      pos[i3 + 2] = cz + nz * thick;

      nor[i3] = nx;
      nor[i3 + 1] = ny;
      nor[i3 + 2] = nz;

      uv[idx] = u * 22 + s * 4;
      idx++;
    }
  }

  for (let r = 0; r < rungCount; r++) {
    const u = (r + 0.5) / rungCount;
    const angle = u * turns * Math.PI * 2;
    const y = (u - 0.5) * height;
    const ax = Math.cos(angle) * radius;
    const az = Math.sin(angle) * radius;
    const bx = -ax;
    const bz = -az;

    for (let k = 0; k < ptsPerRung; k++) {
      const t = k / (ptsPerRung - 1);
      const sub = (k % 4) * (Math.PI * 0.5);
      const thick = 0.032;

      const i3 = idx * 3;
      pos[i3] = ax + (bx - ax) * t;
      pos[i3 + 1] = y + Math.sin(sub) * thick;
      pos[i3 + 2] = az + (bz - az) * t + Math.cos(sub) * thick;

      nor[i3] = Math.sin(angle);
      nor[i3 + 1] = 0.72;
      nor[i3 + 2] = -Math.cos(angle);

      uv[idx] = r * 0.8 + t * 8;
      idx++;
    }
  }

  return buf;
}

export default function AsciiHologram3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<ShapeMode>("knot");
  const modeRef = useRef<ShapeMode>("knot");
  const [fps, setFps] = useState(60);
  const [isDragging, setIsDragging] = useState(false);
  const { t } = useLang();

  const shapesRef = useRef<Record<ShapeMode, ShapeBuffer> | null>(null);
  const currentRef = useRef<ShapeBuffer | null>(null);

  const pointerRef = useRef({
    x: -9999,
    y: -9999,
    nx: 0,
    ny: 0,
    smoothNx: 0,
    smoothNy: 0,
    active: false,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const rotRef = useRef({
    ax: 0.32,
    ay: 0,
    vx: 0,
    vy: 0.0085,
  });

  const pulsesRef = useRef<
    { x: number; y: number; radius: number; strength: number }[]
  >([]);

  const handleSelectMode = useCallback((nextMode: ShapeMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      pulsesRef.current.push({
        x: rect.width * 0.5,
        y: rect.height * 0.5,
        radius: 0,
        strength: 0.9,
      });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    if (!shapesRef.current) {
      const knot = generateTorusKnot();
      const globe = generateCyberGlobe();
      const tesseract = createEmptyBuffer();
      updateTesseractInPlace(0, tesseract);
      const helix = generateCodeHelix();
      shapesRef.current = { knot, globe, tesseract, helix };

      const initial = createEmptyBuffer();
      initial.pos.set(knot.pos);
      initial.nor.set(knot.nor);
      initial.uv.set(knot.uv);
      currentRef.current = initial;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    const cellW = 7.4;
    const cellH = 11.4;

    let zBuf = new Float32Array(0);
    let lumBuf = new Float32Array(0);
    let energyBuf = new Float32Array(0);
    let phaseBuf = new Float32Array(0);
    let occupied = new Uint8Array(0);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(260, Math.floor(rect.width));
      const nextH = Math.max(300, Math.floor(rect.height));
      if (nextW === width && nextH === height) return;

      width = nextW;
      height = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / cellW);
      rows = Math.ceil(height / cellH);
      const size = cols * rows;
      zBuf = new Float32Array(size);
      lumBuf = new Float32Array(size);
      energyBuf = new Float32Array(size);
      phaseBuf = new Float32Array(size);
      occupied = new Uint8Array(size);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    io.observe(container);

    let tabVisible = !document.hidden;
    const onVisibility = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Pre-built warm ink-on-beige color ramps (zero per-frame string allocation!)
    // Soft stone taupe (depth/back) -> rich charcoal espresso (front/highlight)
    const inkPalette: string[] = [];
    // Interactive warm terracotta / burnt-amber ink when hovered or clicked
    const accentPalette: string[] = [];
    for (let k = 0; k < 16; k++) {
      const t = k / 15;
      const r = Math.round(145 - t * 117); // 145 -> 28
      const g = Math.round(134 - t * 109); // 134 -> 25
      const b = Math.round(120 - t * 97);  // 120 -> 23
      const a = (0.28 + t * 0.7).toFixed(2);
      inkPalette.push(`rgba(${r},${g},${b},${a})`);

      const ar = Math.round(194 - t * 22); // warm terracotta #b45309
      const ag = Math.round(108 - t * 32);
      const ab = Math.round(35 - t * 22);
      accentPalette.push(`rgba(${ar},${ag},${ab},${(0.65 + t * 0.35).toFixed(2)})`);
    }

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();
    let fpsAccum = 0;
    let fpsFrames = 0;
    let hudTimer = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible || !tabVisible || width === 0 || height === 0) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      time += reducedMotion ? dt * 0.25 : dt;

      fpsAccum += dt;
      fpsFrames++;
      hudTimer += dt;
      if (hudTimer >= 0.35) {
        setFps(fpsAccum > 0 ? Math.min(60, Math.round(fpsFrames / fpsAccum)) : 60);
        fpsAccum = 0;
        fpsFrames = 0;
        hudTimer = 0;
      }

      const activeMode = modeRef.current;
      const shapes = shapesRef.current!;
      const cur = currentRef.current!;

      if (activeMode === "tesseract") {
        updateTesseractInPlace(time * 0.65, shapes.tesseract);
      }

      const target = shapes[activeMode];
      const morphLerp = Math.min(1, dt * 6.5);
      const curPos = cur.pos;
      const curNor = cur.nor;
      const curUv = cur.uv;
      const tgtPos = target.pos;
      const tgtNor = target.nor;
      const tgtUv = target.uv;

      for (let i = 0; i < POINT_COUNT * 3; i++) {
        curPos[i] += (tgtPos[i] - curPos[i]) * morphLerp;
        curNor[i] += (tgtNor[i] - curNor[i]) * morphLerp;
      }
      for (let i = 0; i < POINT_COUNT; i++) {
        curUv[i] += (tgtUv[i] - curUv[i]) * morphLerp;
      }

      const ptr = pointerRef.current;
      const rot = rotRef.current;
      const targetNx = ptr.active ? ptr.nx : 0;
      const targetNy = ptr.active ? ptr.ny : 0;
      const ptrLerp = Math.min(1, dt * 6);
      ptr.smoothNx += (targetNx - ptr.smoothNx) * ptrLerp;
      ptr.smoothNy += (targetNy - ptr.smoothNy) * ptrLerp;

      if (!ptr.dragging) {
        const baseVy = reducedMotion ? 0.002 : 0.0082;
        rot.vy += (baseVy - rot.vy) * Math.min(1, dt * 3.5);
        rot.vx *= Math.pow(0.92, dt * 60);

        rot.ay += (rot.vy + ptr.smoothNx * 0.0075) * (dt * 60);
        const idleAx = 0.28 + Math.sin(time * 0.5) * 0.12 + ptr.smoothNy * 0.4;
        rot.ax += rot.vx * (dt * 60) + (idleAx - rot.ax) * Math.min(1, dt * 3.5);
      }

      const pulses = pulsesRef.current;
      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].radius += dt * 360;
        pulses[i].strength -= dt * 1.15;
        if (pulses[i].strength <= 0) pulses.splice(i, 1);
      }

      ctx.clearRect(0, 0, width, height);
      zBuf.fill(-999);
      occupied.fill(0);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);
      const camZ = 4.55;
      const focal = minDim * 1.12;

      const cosX = Math.cos(rot.ax);
      const sinX = Math.sin(rot.ax);
      const cosY = Math.cos(rot.ay);
      const sinY = Math.sin(rot.ay);

      const lx = Math.cos(time * 0.55) * 0.5;
      const ly = -0.62;
      const lz = 0.78;
      const lLen = Math.hypot(lx, ly, lz);
      const nLx = lx / lLen;
      const nLy = ly / lLen;
      const nLz = lz / lLen;

      // Subtle minimal shadow ellipse underneath the floating sculpture
      const shadow = ctx.createRadialGradient(
        cx,
        height * 0.86,
        6,
        cx,
        height * 0.86,
        minDim * 0.34
      );
      shadow.addColorStop(0, "rgba(120, 113, 108, 0.14)");
      shadow.addColorStop(1, "rgba(120, 113, 108, 0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(cx, height * 0.86, minDim * 0.32, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Project all 4,800 3D points into ASCII Z-buffer
      for (let i = 0; i < POINT_COUNT; i++) {
        const i3 = i * 3;
        let x = curPos[i3];
        let y = curPos[i3 + 1];
        let z = curPos[i3 + 2];

        const ripple = Math.sin(curUv[i] * 1.1 - time * 3.0) * 0.015;
        x += curNor[i3] * ripple;
        y += curNor[i3 + 1] * ripple;
        z += curNor[i3 + 2] * ripple;

        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const denom = camZ - z2;
        if (denom <= 0.6) continue;
        const invZ = 1 / denom;

        let sx = cx + x1 * focal * invZ;
        let sy = cy + y2 * focal * invZ;

        const nx0 = curNor[i3];
        const ny0 = curNor[i3 + 1];
        const nz0 = curNor[i3 + 2];
        const nx1 = nx0 * cosY + nz0 * sinY;
        const nz1 = -nx0 * sinY + nz0 * cosY;
        const ny2 = ny0 * cosX - nz1 * sinX;
        const nz2 = ny0 * sinX + nz1 * cosX;

        let energy = 0;

        // Smooth interactive mouse bend & warm terracotta highlight
        if (ptr.active) {
          const dx = sx - ptr.x;
          const dy = sy - ptr.y;
          const distSq = dx * dx + dy * dy;
          const fieldR = 105;
          if (distSq < fieldR * fieldR) {
            const dist = Math.sqrt(distSq) || 1;
            const t = 1 - dist / fieldR;
            const smooth = t * t;
            sx += (dx / dist) * smooth * 20;
            sy += (dy / dist) * smooth * 20;
            energy = Math.max(energy, smooth * 1.1);
          }
        }

        // Click / morph ripple wave
        for (let p = 0; p < pulses.length; p++) {
          const pulse = pulses[p];
          const pdx = sx - pulse.x;
          const pdy = sy - pulse.y;
          const pDist = Math.hypot(pdx, pdy);
          const band = Math.abs(pDist - pulse.radius);
          if (band < 40) {
            const inf = (1 - band / 40) * pulse.strength;
            const invD = 1 / (pDist || 1);
            sx += pdx * invD * inf * 10;
            sy += pdy * invD * inf * 10;
            energy = Math.max(energy, inf * 1.15);
          }
        }

        const col = Math.floor(sx / cellW);
        const row = Math.floor(sy / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

        const cellIdx = row * cols + col;
        if (invZ > zBuf[cellIdx]) {
          zBuf[cellIdx] = invZ;
          occupied[cellIdx] = 1;

          const diffuse = Math.max(0, nx1 * nLx + ny2 * nLy + nz2 * nLz);
          const rim = Math.pow(1 - Math.abs(nz2), 2) * 0.35;
          const depth = Math.max(0, Math.min(1, (z2 + 1.45) / 2.9));
          // Subtle traveling highlight band across the 3D surface
          const bandWave =
            Math.pow(Math.max(0, Math.sin(sy * 0.032 - time * 3.0)), 12) * 0.25;

          const lum = Math.min(
            1,
            0.12 + diffuse * 0.58 + rim + depth * 0.24 + bandWave + energy * 0.3
          );
          lumBuf[cellIdx] = lum;
          energyBuf[cellIdx] = energy + bandWave * 0.5;
          phaseBuf[cellIdx] = curUv[i];
        }
      }

      // Render crisp monospace ink characters
      ctx.font =
        "500 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      ctx.textBaseline = "top";

      const flowTick = time * 9;

      for (let r = 0; r < rows; r++) {
        const yPos = r * cellH;
        const rowOffset = r * cols;

        for (let c = 0; c < cols; c++) {
          const idx = rowOffset + c;
          if (!occupied[idx]) continue;

          const lum = lumBuf[idx];
          const energy = energyBuf[idx];
          const phase = phaseBuf[idx];

          const bandIdx = Math.min(
            BAND_CHARS.length - 1,
            Math.max(0, Math.floor(lum * BAND_CHARS.length))
          );
          const band = BAND_CHARS[bandIdx];
          const charIdx =
            Math.abs(Math.floor(phase * 1.4 - flowTick + (energy > 0.3 ? r + c : 0))) %
            band.length;
          const ch = band[charIdx];

          const colorIdx = Math.min(15, Math.max(0, Math.floor(lum * 15)));
          ctx.fillStyle =
            energy > 0.26 ? accentPalette[colorIdx] : inkPalette[colorIdx];
          ctx.fillText(ch, c * cellW, yPos);
        }
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ptr = pointerRef.current;

    if (ptr.dragging) {
      const dx = e.clientX - ptr.lastX;
      const dy = e.clientY - ptr.lastY;
      rotRef.current.ay += dx * 0.009;
      rotRef.current.ax = Math.max(
        -1.35,
        Math.min(1.35, rotRef.current.ax + dy * 0.009)
      );
      rotRef.current.vy = dx * 0.0018;
      rotRef.current.vx = dy * 0.0015;
      ptr.lastX = e.clientX;
      ptr.lastY = e.clientY;
    }

    ptr.x = x;
    ptr.y = y;
    ptr.nx = Math.max(-1, Math.min(1, (x / rect.width) * 2 - 1));
    ptr.ny = Math.max(-1, Math.min(1, (y / rect.height) * 2 - 1));
    ptr.active = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ptr = pointerRef.current;
    ptr.dragging = true;
    ptr.lastX = e.clientX;
    ptr.lastY = e.clientY;
    ptr.x = x;
    ptr.y = y;
    ptr.active = true;
    setIsDragging(true);

    pulsesRef.current.push({ x, y, radius: 0, strength: 0.95 });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerRef.current.dragging = false;
    setIsDragging(false);
  };

  const handlePointerLeave = () => {
    if (!pointerRef.current.dragging) {
      pointerRef.current.active = false;
    }
  };

  const activeShape = SHAPES.find((s) => s.id === mode) ?? SHAPES[0];

  return (
    <div className="relative flex flex-col">
      {/* Minimal Software-Engineer Window Frame on Warm Sand Paper */}
      <div className="overflow-hidden rounded-2xl border border-[#dcd2c0] bg-[#fbf9f5] shadow-[0_18px_50px_-24px_rgba(28,25,23,0.16)]">
        {/* Clean minimal editor title bar */}
        <div className="flex items-center justify-between border-b border-[#e8e0d2] bg-[#f2ece1] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6cbb8]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6cbb8]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#d6cbb8]" />
            <span className="ml-2 font-mono text-[11px] text-stone-500">
              {activeShape.file}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-stone-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            <span>{fps} fps</span>
          </div>
        </div>

        {/* Interactive 3D ASCII Canvas Stage */}
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className={`relative h-[380px] w-full bg-[#f5f0e6]/70 select-none touch-none sm:h-[430px] lg:h-[460px] ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          aria-label="Interactive 3D ASCII Art — move cursor or drag to rotate, click to ripple"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Minimal whisper-quiet interaction cue */}
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[10px] text-stone-400">
            <span>{t("ascii.hint")}</span>
            <span className="hidden sm:inline">
              {POINT_COUNT.toLocaleString("en-US")} pts
            </span>
          </div>
        </div>
      </div>

      {/* Minimal Shape Switcher */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
          mesh://
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {SHAPES.map((shape) => {
            const active = shape.id === mode;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => handleSelectMode(shape.id)}
                className={`rounded-lg border px-3 py-1 font-mono text-[11px] transition-all duration-200 ${
                  active
                    ? "border-stone-900 bg-stone-900 text-[#faf7f2]"
                    : "border-[#dfd6c5] bg-[#fbf9f5] text-stone-500 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                {shape.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
