"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLang } from "@/components/LanguageProvider";
import {
  HOLOGRAM_POINT_COUNT,
  HOLOGRAM_SHAPES,
  buildPalettes,
  buildRipplePalettes,
  decodePackedHologram,
  type DecodedHologramMesh,
  type HologramId,
} from "@/lib/holograms/types";
import {
  EFFECT_START as REBORN_EFFECT_START,
  PACKED_B64 as REBORN_B64,
} from "@/lib/holograms/reborn";

const BAND_CHARS = [
  " .·`",
  ":;-,",
  "+=*~",
  "01/#",
  "@%#W",
];

// Rasengan 3D center in Naruto world space (palm foreground)
const RASENGAN_CX = 0.62;
const RASENGAN_CY = 0.48;
const RASENGAN_CZ = 0.56;

async function fetchHologramMesh(id: HologramId): Promise<DecodedHologramMesh> {
  switch (id) {
    case "reborn":
      return decodePackedHologram("reborn", REBORN_B64, REBORN_EFFECT_START);
    case "naruto": {
      const mod = await import("@/lib/holograms/naruto");
      return decodePackedHologram("naruto", mod.PACKED_B64, mod.EFFECT_START);
    }
    case "manutd": {
      const mod = await import("@/lib/holograms/manutd");
      return decodePackedHologram("manutd", mod.PACKED_B64, mod.EFFECT_START);
    }
    case "eagles": {
      const mod = await import("@/lib/holograms/eagles");
      return decodePackedHologram("eagles", mod.PACKED_B64, mod.EFFECT_START);
    }
    case "dnd": {
      const mod = await import("@/lib/holograms/dnd");
      return decodePackedHologram("dnd", mod.PACKED_B64, mod.EFFECT_START);
    }
  }
}

export default function AsciiHologram3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<HologramId>("reborn");
  const modeRef = useRef<HologramId>("reborn");
  const [loadingId, setLoadingId] = useState<HologramId | null>(null);
  const [fps, setFps] = useState(60);
  const [isDragging, setIsDragging] = useState(false);
  const { t } = useLang();

  const meshesRef = useRef<Partial<Record<HologramId, DecodedHologramMesh>>>({});
  const currentRef = useRef<{
    pos: Float32Array;
    nor: Float32Array;
    uv: Float32Array;
    ink: Float32Array;
  } | null>(null);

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
    ax: 0.03,
    ay: 0,
    vx: 0,
    vy: 0,
  });

  const pulsesRef = useRef<
    { x: number; y: number; radius: number; strength: number }[]
  >([]);

  const handleSelectMode = useCallback(async (nextMode: HologramId) => {
    if (!meshesRef.current[nextMode]) {
      setLoadingId(nextMode);
      try {
        meshesRef.current[nextMode] = await fetchHologramMesh(nextMode);
      } finally {
        setLoadingId((cur) => (cur === nextMode ? null : cur));
      }
    }

    modeRef.current = nextMode;
    setMode(nextMode);
    rotRef.current.vx = 0;
    rotRef.current.vy = 0;

    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      pulsesRef.current.push({
        x: rect.width * 0.5,
        y: rect.height * 0.5,
        radius: 0,
        strength: 1.0,
      });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // Decode default Reborn (Tsuna Hyper Dying Will) immediately (0ms initial paint)
    if (!meshesRef.current.reborn) {
      const reborn = decodePackedHologram(
        "reborn",
        REBORN_B64,
        REBORN_EFFECT_START
      );
      meshesRef.current.reborn = reborn;
      currentRef.current = {
        pos: new Float32Array(reborn.pos),
        nor: new Float32Array(reborn.nor),
        uv: new Float32Array(reborn.uv),
        ink: new Float32Array(reborn.ink),
      };
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let cellW = 4.6;
    let cellH = 6.6;

    let zBuf = new Float32Array(0);
    let lumBuf = new Float32Array(0);
    let energyBuf = new Float32Array(0);
    let phaseBuf = new Float32Array(0);
    let catBuf = new Uint8Array(0);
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

      cellW = width < 400 ? 4.3 : 4.6;
      cellH = width < 400 ? 6.2 : 6.6;
      cols = Math.ceil(width / cellW);
      rows = Math.ceil(height / cellH);
      const size = cols * rows;

      zBuf = new Float32Array(size);
      lumBuf = new Float32Array(size);
      energyBuf = new Float32Array(size);
      phaseBuf = new Float32Array(size);
      catBuf = new Uint8Array(size);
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

    // Pre-built color ramps (zero per-frame string allocations!)
    const palettes = buildPalettes();
    const ripplePalettes = buildRipplePalettes();
    const metaById = Object.fromEntries(
      HOLOGRAM_SHAPES.map((s) => [s.id, s])
    ) as Record<HologramId, (typeof HOLOGRAM_SHAPES)[number]>;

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
        setFps(
          fpsAccum > 0 ? Math.min(60, Math.round(fpsFrames / fpsAccum)) : 60
        );
        fpsAccum = 0;
        fpsFrames = 0;
        hudTimer = 0;
      }

      const activeId = modeRef.current;
      const target = meshesRef.current[activeId] ?? meshesRef.current.reborn!;
      const cur = currentRef.current!;
      const activeMeta = metaById[target.id];
      const activePalettes = palettes[target.id];
      const activeRipple = ripplePalettes[target.id];

      // Smooth 3D point-cloud morphing
      const morphLerp = Math.min(1, dt * 7.2);
      const curPos = cur.pos;
      const curNor = cur.nor;
      const curUv = cur.uv;
      const curInk = cur.ink;
      const tgtPos = target.pos;
      const tgtNor = target.nor;
      const tgtUv = target.uv;
      const tgtInk = target.ink;
      const tgtCat = target.cat;

      for (let i = 0; i < HOLOGRAM_POINT_COUNT * 3; i++) {
        curPos[i] += (tgtPos[i] - curPos[i]) * morphLerp;
        curNor[i] += (tgtNor[i] - curNor[i]) * morphLerp;
      }
      for (let i = 0; i < HOLOGRAM_POINT_COUNT; i++) {
        curUv[i] += (tgtUv[i] - curUv[i]) * morphLerp;
        curInk[i] += (tgtInk[i] - curInk[i]) * morphLerp;
      }

      const ptr = pointerRef.current;
      const rot = rotRef.current;
      const targetNx = ptr.active ? ptr.nx : 0;
      const targetNy = ptr.active ? ptr.ny : 0;
      const ptrLerp = Math.min(1, dt * 6);
      ptr.smoothNx += (targetNx - ptr.smoothNx) * ptrLerp;
      ptr.smoothNy += (targetNy - ptr.smoothNy) * ptrLerp;

      if (!ptr.dragging) {
        while (rot.ay > Math.PI) rot.ay -= Math.PI * 2;
        while (rot.ay < -Math.PI) rot.ay += Math.PI * 2;

        const heroAy =
          (reducedMotion ? 0 : Math.sin(time * 0.72) * 0.24) +
          ptr.smoothNx * 0.44;
        const heroAx =
          (reducedMotion ? 0.02 : Math.sin(time * 0.5) * 0.06) +
          ptr.smoothNy * 0.24;

        rot.vx *= Math.pow(0.88, dt * 60);
        rot.vy *= Math.pow(0.88, dt * 60);
        rot.ay +=
          rot.vy * (dt * 60) + (heroAy - rot.ay) * Math.min(1, dt * 3.8);
        rot.ax +=
          rot.vx * (dt * 60) + (heroAx - rot.ax) * Math.min(1, dt * 3.8);
      }

      const pulses = pulsesRef.current;
      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].radius += dt * 380;
        pulses[i].strength -= dt * 1.15;
        if (pulses[i].strength <= 0) pulses.splice(i, 1);
      }

      ctx.clearRect(0, 0, width, height);
      zBuf.fill(-999);
      occupied.fill(0);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);
      const camZ = 4.65;
      const focal = minDim * 1.32;

      const cosX = Math.cos(rot.ax);
      const sinX = Math.sin(rot.ax);
      const cosY = Math.cos(rot.ay);
      const sinY = Math.sin(rot.ay);

      const lx = Math.cos(time * 0.55) * 0.45;
      const ly = -0.58;
      const lz = 0.82;
      const lLen = Math.hypot(lx, ly, lz);
      const nLx = lx / lLen;
      const nLy = ly / lLen;
      const nLz = lz / lLen;

      // Subtle theme-matched ambient aura wash on warm paper
      const [ar, ag, ab] = activeMeta.auraRgb;
      const aura = ctx.createRadialGradient(
        cx,
        cy,
        minDim * 0.06,
        cx,
        cy,
        minDim * 0.48
      );
      aura.addColorStop(0, `rgba(${ar},${ag},${ab},0.09)`);
      aura.addColorStop(0.65, `rgba(${ar},${ag},${ab},0.025)`);
      aura.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Subtle shadow ellipse underneath the floating hologram
      const shadow = ctx.createRadialGradient(
        cx,
        height * 0.91,
        6,
        cx,
        height * 0.91,
        minDim * 0.36
      );
      shadow.addColorStop(0, "rgba(120, 113, 108, 0.14)");
      shadow.addColorStop(1, "rgba(120, 113, 108, 0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(cx, height * 0.91, minDim * 0.34, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Precomputed trig for live per-shape 3D particle effects
      const rasCos1 = Math.cos(time * 4.2);
      const rasSin1 = Math.sin(time * 4.2);
      const rasCos2 = Math.cos(time * 2.7);
      const rasSin2 = Math.sin(time * 2.7);
      const orbitCos = Math.cos(time * 0.6);
      const orbitSin = Math.sin(time * 0.6);

      const effectStart = target.effectStart;
      const isNaruto = target.id === "naruto";
      const isReborn = target.id === "reborn";
      const isEagles = target.id === "eagles";

      // Project all 7,200 3D points into ASCII Z-buffer
      for (let i = 0; i < HOLOGRAM_POINT_COUNT; i++) {
        const i3 = i * 3;
        let x = curPos[i3];
        let y = curPos[i3 + 1];
        let z = curPos[i3 + 2];

        const isEffect = i >= effectStart;
        if (isEffect) {
          if (isNaruto) {
            // LIVE 3D SPINNING RASENGAN VORTEX right in Naruto's palm!
            const dx = x - RASENGAN_CX;
            const dy = y - RASENGAN_CY;
            const dz = z - RASENGAN_CZ;
            // Spin rapidly around dual tilted axes like swirling chakra
            const rx = dx * rasCos1 - dz * rasSin1;
            const rz1 = dx * rasSin1 + dz * rasCos1;
            const ry = dy * rasCos2 - rz1 * rasSin2;
            const rz = dy * rasSin2 + rz1 * rasCos2;
            const pulseScale = 1 + Math.sin(time * 6 + i * 0.1) * 0.05;
            x = RASENGAN_CX + rx * pulseScale;
            y = RASENGAN_CY + ry * pulseScale;
            z = RASENGAN_CZ + rz * pulseScale;
          } else if (isReborn) {
            // LIVE RISING DYING WILL SKY FLAME EMBERS!
            const rise = ((time * 0.55 + (i % 97) * 0.03) % 1) * 0.36;
            const flicker = Math.sin(time * 7 + i * 0.3) * 0.04;
            x += flicker;
            y -= rise;
            z += Math.cos(time * 5 + i * 0.2) * 0.04;
          } else if (isEagles) {
            // LIVE AERODYNAMIC WIND STREAMLINES sweeping left -> right
            const sweep = ((x + 1.55 + time * 0.95) % 3.15) - 1.55;
            x = sweep;
            y += Math.sin(sweep * 2.5 - time * 4) * 0.035;
          } else {
            // LIVE ORBITING 3D HALO (Man Utd & D&D)
            const rx = x * orbitCos - z * orbitSin * 0.45;
            const ry = y + Math.sin(time * 2.2 + i * 0.12) * 0.03;
            const rz = x * orbitSin * 0.38 + z * orbitCos;
            x = rx;
            y = ry;
            z = rz;
          }
        } else {
          // Ultra-gentle breathing depth shimmer on main sculpture
          z += Math.sin(time * 1.9 + y * 1.4) * 0.005;
        }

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

        // Smooth interactive mouse field
        if (ptr.active) {
          const dx = sx - ptr.x;
          const dy = sy - ptr.y;
          const distSq = dx * dx + dy * dy;
          const fieldR = 86;
          if (distSq < fieldR * fieldR) {
            const dist = Math.sqrt(distSq) || 1;
            const tf = 1 - dist / fieldR;
            const smooth = tf * tf;
            sx += (dx / dist) * smooth * 10;
            sy += (dy / dist) * smooth * 10;
            energy = Math.max(energy, smooth * 1.05);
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
            sx += pdx * invD * inf * 9;
            sy += pdy * invD * inf * 9;
            energy = Math.max(energy, inf * 1.15);
          }
        }

        const col = Math.floor(sx / cellW);
        const row = Math.floor(sy / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

        const cellIdx = row * cols + col;
        const pCat = tgtCat[i];

        // Keep iconic fine features (eyes, Rasengan, flames, "20", text) sharp in Z-buffer
        let priorityBias = 0;
        if (pCat === 0) priorityBias = 0.015;
        else if (isNaruto && pCat === 5) priorityBias = 0.026;
        else if (isNaruto && pCat === 7) priorityBias = 0.022;
        else if (isReborn && (pCat === 4 || pCat === 3)) priorityBias = 0.018;
        else if (isEagles && pCat === 6) priorityBias = 0.025;

        const zScore = invZ + priorityBias;
        if (zScore > zBuf[cellIdx]) {
          zBuf[cellIdx] = zScore;
          occupied[cellIdx] = 1;
          catBuf[cellIdx] = pCat;

          const diffuse = Math.max(0, nx1 * nLx + ny2 * nLy + nz2 * nLz);
          const depth = Math.max(0, Math.min(1, (z2 + 1.45) / 2.9));
          const bandWave =
            Math.pow(Math.max(0, Math.sin(sy * 0.032 - time * 2.8)), 14) * 0.2;

          const baseInk = curInk[i];
          const litInk = Math.min(
            1,
            Math.max(
              0.02,
              baseInk * (0.84 + diffuse * 0.24 + depth * 0.14) +
                bandWave * 0.12
            )
          );
          lumBuf[cellIdx] = litInk;
          energyBuf[cellIdx] = energy + bandWave * 0.45;
          phaseBuf[cellIdx] = curUv[i];
        }
      }

      // Render crisp monospace characters
      ctx.font =
        width < 400
          ? "600 7.4px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          : "600 8px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      ctx.textBaseline = "top";

      const flowTick = time * 4.8;

      for (let r = 0; r < rows; r++) {
        const yPos = r * cellH;
        const rowOffset = r * cols;

        for (let c = 0; c < cols; c++) {
          const idx = rowOffset + c;
          if (!occupied[idx]) continue;

          const lum = lumBuf[idx];
          const energy = energyBuf[idx];
          const phase = phaseBuf[idx];
          const pCat = catBuf[idx];

          const bandIdx = Math.min(
            BAND_CHARS.length - 1,
            Math.max(0, Math.floor(lum * 4.99))
          );
          const band = BAND_CHARS[bandIdx];

          // Animated swirling glyphs on Rasengan / flames / effects + gentle shimmer on sculpture
          const isAnimatedEnergy =
            pCat === 7 ||
            (isReborn && (pCat === 3 || pCat === 4)) ||
            energy > 0.32;
          const animStep = isAnimatedEnergy
            ? Math.floor(phase * 1.8 - flowTick * 2.4)
            : Math.floor(c * 3 + r * 7 + (bandIdx >= 3 ? flowTick * 0.24 : 0));
          const ch = band[Math.abs(animStep) % band.length];
          if (ch === " ") continue;

          const colorIdx = Math.min(15, Math.max(0, Math.floor(lum * 15)));
          if (energy > 0.44 && pCat !== 0) {
            ctx.fillStyle = activeRipple[colorIdx];
          } else {
            ctx.fillStyle = activePalettes[pCat][colorIdx];
          }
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

  const activeShape =
    HOLOGRAM_SHAPES.find((s) => s.id === mode) ?? HOLOGRAM_SHAPES[0];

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
          aria-label="Interactive 3D ASCII Hologram — move cursor or drag to rotate, click to ripple"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Minimal whisper-quiet interaction cue */}
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[10px] text-stone-400">
            <span>{t("ascii.hint")}</span>
            <span className="hidden sm:inline">
              {HOLOGRAM_POINT_COUNT.toLocaleString("en-US")} pts
            </span>
          </div>
        </div>
      </div>

      {/* Custom Theme Hologram Switcher */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
          holo://
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {HOLOGRAM_SHAPES.map((shape) => {
            const active = shape.id === mode;
            const isLoading = loadingId === shape.id;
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
                {isLoading ? `${shape.label}...` : shape.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
