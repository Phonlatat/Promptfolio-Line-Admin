"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { useLang } from "@/components/LanguageProvider";
import {
  REBORN_TRACKS,
  REBORN_TRACK_LIST,
  RebornLofiEngine,
  type RebornAudioMode,
  type RebornTrackId,
} from "@/lib/reborn-lofi-engine";

const VOLUME_STORAGE_KEY = "promptfolio_reborn_bgm_vol";
const MODE_STORAGE_KEY = "promptfolio_reborn_bgm_mode_v2";
const TRACK_STORAGE_KEY = "promptfolio_reborn_bgm_track_v1";

// Deterministic ember particles for the Dying Will Sky Flame aura
const FLAME_EMBERS = [
  { id: "e1", left: "16%", delay: "0s", dur: "1.9s", size: 3.5 },
  { id: "e2", left: "34%", delay: "0.45s", dur: "2.3s", size: 2.5 },
  { id: "e3", left: "52%", delay: "0.9s", dur: "1.7s", size: 4 },
  { id: "e4", left: "70%", delay: "0.25s", dur: "2.1s", size: 3 },
  { id: "e5", left: "84%", delay: "1.15s", dur: "2.4s", size: 2.5 },
  { id: "e6", left: "44%", delay: "1.45s", dur: "2.0s", size: 3 },
] as const;

const BAR_COUNT = 12;
const DEFAULT_PREF_SNAPSHOT = "0.42|melody|sky";

const prefListeners = new Set<() => void>();

function subscribePrefs(listener: () => void) {
  prefListeners.add(listener);
  return () => {
    prefListeners.delete(listener);
  };
}

function getPrefsSnapshot(): string {
  try {
    const rawVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    const parsedVol = rawVol !== null ? Number(rawVol) : 0.42;
    const vol =
      !Number.isNaN(parsedVol) && parsedVol >= 0 && parsedVol <= 1
        ? parsedVol
        : 0.42;
    const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    const mode: RebornAudioMode = rawMode === "lofi" ? "lofi" : "melody";
    const rawTrack = window.localStorage.getItem(TRACK_STORAGE_KEY);
    const track: RebornTrackId = rawTrack === "88" ? "88" : "sky";
    return `${vol}|${mode}|${track}`;
  } catch {
    return DEFAULT_PREF_SNAPSHOT;
  }
}

function getServerPrefsSnapshot(): string {
  return DEFAULT_PREF_SNAPSHOT;
}

function notifyPrefsChange() {
  prefListeners.forEach((fn) => fn());
}

export default function RebornMusicPlayer() {
  const pathname = usePathname();
  const { lang } = useLang();

  const engineRef = useRef<RebornLofiEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);

  const prefSnapshot = useSyncExternalStore(
    subscribePrefs,
    getPrefsSnapshot,
    getServerPrefsSnapshot
  );
  const [volStr, modeStr, trackStr] = prefSnapshot.split("|");
  const volume = Number(volStr) || 0;
  const mode: RebornAudioMode = modeStr === "lofi" ? "lofi" : "melody";
  const track: RebornTrackId = trackStr === "88" ? "88" : "sky";
  const currentTrack = REBORN_TRACKS[track];

  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bars, setBars] = useState<number[]>(() => new Array(BAR_COUNT).fill(0));
  const [energy, setEnergy] = useState(0);

  const isHidden =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/PKSign");

  // Cleanup audio engine on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Pause automatically if user navigates to /admin or /login
  useEffect(() => {
    if (isHidden && engineRef.current?.getPlaying()) {
      engineRef.current.pause();
    }
  }, [isHidden]);

  // Real-time flame equalizer animation loop (throttled ~30fps for low CPU)
  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      if (now - lastFrameRef.current >= 34) {
        lastFrameRef.current = now;
        const engine = engineRef.current;
        if (engine) {
          const viz = engine.getVisualizerLevels(BAR_COUNT);
          setBars(viz.bars);
          setEnergy(viz.energy);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [playing]);

  if (isHidden) return null;

  function getOrCreateEngine(): RebornLofiEngine {
    if (!engineRef.current) {
      const eng = new RebornLofiEngine();
      eng.setVolume(volume);
      eng.setMuted(muted);
      eng.setMode(mode);
      eng.setTrack(track);
      eng.setOnPlayingChange((nextPlaying) => {
        setPlaying(nextPlaying);
        if (!nextPlaying) {
          setBars(new Array(BAR_COUNT).fill(0));
          setEnergy(0);
        }
      });
      engineRef.current = eng;
    }
    return engineRef.current;
  }

  async function togglePlay() {
    const engine = getOrCreateEngine();
    if (playing) {
      engine.pause();
    } else {
      await engine.start();
    }
  }

  function handleVolumeChange(next: number) {
    const clamped = Math.min(1, Math.max(0, next));
    if (clamped > 0 && muted) setMuted(false);
    engineRef.current?.setVolume(clamped);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // ignore
    }
    notifyPrefsChange();
  }

  function toggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    engineRef.current?.setMuted(nextMuted);
  }

  function handleModeChange(nextMode: RebornAudioMode) {
    engineRef.current?.setMode(nextMode);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
    notifyPrefsChange();
  }

  function handleTrackChange(nextTrack: RebornTrackId) {
    engineRef.current?.setTrack(nextTrack);
    try {
      window.localStorage.setItem(TRACK_STORAGE_KEY, nextTrack);
    } catch {
      // ignore
    }
    notifyPrefsChange();
  }

  function cycleTrack(direction: -1 | 1) {
    const idx = REBORN_TRACK_LIST.findIndex((t) => t.id === track);
    const nextIdx =
      (idx + direction + REBORN_TRACK_LIST.length) % REBORN_TRACK_LIST.length;
    handleTrackChange(REBORN_TRACK_LIST[nextIdx].id);
  }

  const effectiveVol = muted ? 0 : volume;
  const volPercent = Math.round(effectiveVol * 100);
  const flameScale = playing && !muted ? 1 + energy * 0.28 : 1;

  return (
    <div className="print:hidden">
      {/* Expanded Vongola Sky Flame Deck */}
      <AnimatePresence>
        {expanded && (
          <m.aside
            aria-label="Reborn Lo-Fi Background Music Controls"
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="fixed bottom-20 left-4 z-40 w-[calc(100vw-2rem)] max-w-[320px] overflow-hidden rounded-2xl border border-[#dcd2c0] bg-[#fbf9f5]/95 shadow-[0_24px_60px_-20px_rgba(28,25,23,0.3)] backdrop-blur-md sm:left-6"
          >
            {/* Dying Will Flame Ambient Header */}
            <div className="relative overflow-hidden border-b border-[#e2dacb] bg-gradient-to-br from-[#1c1917] via-[#271c15] to-[#3b2210] px-4 py-3.5 text-[#f6f2ea]">
              {/* Subtle Sky Flame radial aura */}
              <div
                className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full transition-opacity duration-500"
                style={{
                  background:
                    "radial-gradient(circle, rgba(245,158,11,0.42) 0%, rgba(180,83,9,0.16) 45%, transparent 72%)",
                  opacity: playing && !muted ? 0.65 + energy * 0.35 : 0.22,
                }}
              />

              {/* Floating embers when ignited */}
              {playing && !muted && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {FLAME_EMBERS.map((ember) => (
                    <span
                      key={ember.id}
                      className="reborn-ember absolute bottom-0 rounded-full bg-amber-300"
                      style={{
                        left: ember.left,
                        width: `${ember.size}px`,
                        height: `${ember.size}px`,
                        animationDelay: ember.delay,
                        animationDuration: ember.dur,
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Vongola Sky Ring + Flame Emblem */}
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                    <svg
                      viewBox="0 0 48 48"
                      className={`h-11 w-11 ${
                        playing && !muted ? "reborn-ring-spin" : ""
                      }`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r="21"
                        fill="none"
                        stroke="rgba(251,191,36,0.28)"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="16.5"
                        fill="rgba(28,25,23,0.65)"
                        stroke={playing ? "#f59e0b" : "rgba(251,191,36,0.45)"}
                        strokeWidth="1.4"
                      />
                      {/* Vongola X-Crest ticks */}
                      <path
                        d="M24 2.5v4M24 41.5v4M2.5 24h4M41.5 24h4"
                        stroke="#fbbf24"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        opacity={playing ? 0.95 : 0.45}
                      />
                    </svg>

                    {/* Live Dying Will Sky Flame core */}
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className={`pointer-events-none absolute h-6 w-6 transition-transform duration-150 ${
                        playing && !muted ? "reborn-flame-flicker" : ""
                      }`}
                      style={{ transform: `scale(${flameScale})` }}
                    >
                      <defs>
                        <linearGradient
                          id="rebornFlameOuter"
                          x1="0"
                          y1="1"
                          x2="0"
                          y2="0"
                        >
                          <stop offset="0%" stopColor="#b45309" />
                          <stop offset="55%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#fef08a" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M12 2.2c.6 3.1-1.2 4.6-1.9 6.2-.5 1.1-.1 2.2.7 2.8.2-1.1.9-2.1 1.9-2.7-.2 2.1 1.7 3.1 2.4 5.1.8 2.2-.2 5.3-2.5 6.8-.9.6-2 .9-3.1.9-3.2 0-5.7-2.6-5.7-5.8 0-2.9 1.9-5.1 3.5-6.9C9.2 6.5 11.2 4.7 12 2.2Z"
                        fill={
                          playing && !muted
                            ? "url(#rebornFlameOuter)"
                            : "rgba(251,191,36,0.45)"
                        }
                      />
                      <path
                        d="M11.6 11.2c.3 1.4-.6 2.3-.9 3.1-.4 1 .2 2.4 1.3 2.7 1.3.3 2.5-.6 2.6-2 .1-1.5-1.1-2.5-1.3-3.8-.6.6-1.1 1.1-1.7 0Z"
                        fill={playing && !muted ? "#fffbeb" : "rgba(254,243,199,0.5)"}
                      />
                    </svg>
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300/90">
                      Vongola Sky · {currentTrack.number}/{String(REBORN_TRACK_LIST.length).padStart(2, "0")}
                    </p>
                    <p className="truncate text-sm font-semibold tracking-tight text-[#fbf9f5]">
                      {currentTrack.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-stone-300/80">
                      {mode === "melody"
                        ? currentTrack.melodySubtitle[lang === "en" ? "en" : "th"]
                        : currentTrack.lofiSubtitle[lang === "en" ? "en" : "th"]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Minimize music player"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Live Dying Will Equalizer Wave */}
              <div
                aria-hidden="true"
                className="relative mt-3 flex h-8 items-end gap-1 rounded-xl border border-amber-400/15 bg-black/25 px-2.5 py-1.5"
              >
                {bars.map((val, idx) => {
                  const pct = playing && !muted ? Math.max(14, Math.round(val * 100)) : 12;
                  return (
                    <span
                      key={idx}
                      className="flex-1 rounded-full transition-[height,opacity] duration-75"
                      style={{
                        height: `${pct}%`,
                        background:
                          playing && !muted
                            ? "linear-gradient(to top, #b45309, #f59e0b, #fef08a)"
                            : "rgba(251, 191, 36, 0.28)",
                        opacity: playing && !muted ? 0.65 + val * 0.35 : 0.4,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Body Controls */}
            <div className="space-y-3.5 px-4 py-3.5">
              {/* Track Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                    {lang === "en" ? "Playlist" : "เลือกเพลง"}
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleTrack(-1)}
                      aria-label={lang === "en" ? "Previous track" : "เพลงก่อนหน้า"}
                      className="flex h-5 w-5 items-center justify-center rounded-md border border-[#e2dacb] bg-[#f6f2ea] text-stone-600 transition-colors hover:border-amber-800/40 hover:text-amber-900"
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleTrack(1)}
                      aria-label={lang === "en" ? "Next track" : "เพลงถัดไป"}
                      className="flex h-5 w-5 items-center justify-center rounded-md border border-[#e2dacb] bg-[#f6f2ea] text-stone-600 transition-colors hover:border-amber-800/40 hover:text-amber-900"
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div
                  role="group"
                  aria-label="Select track"
                  className="grid grid-cols-2 gap-1.5"
                >
                  {REBORN_TRACK_LIST.map((item) => {
                    const active = item.id === track;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTrackChange(item.id)}
                        aria-pressed={active}
                        className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                          active
                            ? "border-amber-800/45 bg-amber-900/10 text-amber-950 shadow-xs"
                            : "border-[#e2dacb] bg-[#f6f2ea]/70 text-stone-600 hover:border-stone-400/60 hover:text-stone-900"
                        }`}
                      >
                        <span
                          className={`font-mono text-[9.5px] font-semibold ${
                            active ? "text-amber-800" : "text-stone-400"
                          }`}
                        >
                          {item.number}
                        </span>
                        <span className="truncate text-[11px] font-medium">
                          {item.id === "sky" ? "Sky Melody" : "88 (OP 4)"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Play/Pause + Mode Switch */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                    playing
                      ? "bg-amber-800 text-[#fbf9f5] shadow-sm hover:bg-amber-900"
                      : "bg-stone-900 text-[#fbf9f5] hover:bg-amber-900"
                  }`}
                >
                  {playing ? (
                    <>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="6" y="4" width="4" height="16" rx="1" />
                        <rect x="14" y="4" width="4" height="16" rx="1" />
                      </svg>
                      <span>{lang === "en" ? "Pause" : "หยุดเพลง"}</span>
                    </>
                  ) : (
                    <>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M8 5.14v14l11-7-11-7z" />
                      </svg>
                      <span>{lang === "en" ? "Ignite BGM" : "เปิดเพลง"}</span>
                    </>
                  )}
                </button>

                {/* Melody / Lo-Fi toggle */}
                <div
                  role="group"
                  aria-label="Audio style"
                  className="inline-flex rounded-xl border border-[#dfd6c5] bg-[#f2ece1] p-0.5 font-mono text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => handleModeChange("melody")}
                    className={`rounded-[10px] px-2.5 py-1 transition-colors ${
                      mode === "melody"
                        ? "bg-[#fbf9f5] font-semibold text-amber-900 shadow-xs"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    Melody
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("lofi")}
                    className={`rounded-[10px] px-2.5 py-1 transition-colors ${
                      mode === "lofi"
                        ? "bg-[#fbf9f5] font-semibold text-amber-900 shadow-xs"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    Lo-Fi
                  </button>
                </div>
              </div>

              {/* Volume Control Row */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-stone-600 transition-colors hover:text-amber-900"
                  >
                    {muted || effectiveVol === 0 ? (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                        <path d="m22 9-6 6M16 9l6 6" />
                      </svg>
                    ) : (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        {effectiveVol > 0.45 && (
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        )}
                      </svg>
                    )}
                    <span>{lang === "en" ? "Volume" : "ระดับเสียง"}</span>
                  </button>
                  <span className="font-mono text-[11px] font-medium text-amber-900">
                    {volPercent}%
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={volPercent}
                  onChange={(e) => handleVolumeChange(Number(e.target.value) / 100)}
                  aria-label="Background music volume"
                  className="reborn-slider h-1.5 w-full cursor-pointer appearance-none rounded-full"
                  style={{
                    background: `linear-gradient(to right, #b45309 0%, #f59e0b ${volPercent}%, #e2dacb ${volPercent}%, #e2dacb 100%)`,
                  }}
                />
              </div>
            </div>
          </m.aside>
        )}
      </AnimatePresence>

      {/* Floating Compact Reborn Pill (Bottom-Left, mirroring AI Assistant on Bottom-Right) */}
      <div className="fixed bottom-4 left-4 z-40 flex items-center sm:bottom-6 sm:left-6">
        <div
          className={`relative flex items-center gap-1 rounded-full border p-1 pr-2.5 shadow-[0_14px_34px_-12px_rgba(28,25,23,0.34)] backdrop-blur-md transition-all duration-300 ${
            playing
              ? "border-amber-500/45 bg-[#1c1917]/95 text-[#fbf9f5]"
              : "border-[#dcd2c0] bg-[#fbf9f5]/95 text-stone-900 hover:border-amber-800/40"
          }`}
        >
          {/* Ambient Sky Flame Glow Ring when playing */}
          {playing && !muted && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-0.5 -z-10 rounded-full opacity-60 blur-md transition-opacity"
              style={{
                background:
                  "linear-gradient(120deg, rgba(180,83,9,0.55), rgba(245,158,11,0.45), rgba(251,191,36,0.35))",
              }}
            />
          )}

          {/* Direct Play/Pause Flame Crest Button */}
          <m.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={togglePlay}
            aria-label={playing ? "Pause Reborn BGM" : "Play Reborn BGM"}
            title={
              playing
                ? lang === "en"
                  ? "Pause BGM"
                  : "หยุดเพลง"
                : lang === "en"
                  ? "Play Sky Melody & Lo-Fi BGM"
                  : "เปิดเพลงเมโลดี้ / Lo-Fi รีบอร์น"
            }
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              playing
                ? "bg-gradient-to-br from-amber-600 to-amber-800 text-amber-50"
                : "bg-stone-900 text-amber-300 hover:bg-amber-900"
            }`}
          >
            {/* Spinning Vongola Seal Halo */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border border-dashed ${
                playing && !muted
                  ? "reborn-ring-spin border-amber-300/75"
                  : "border-amber-400/25"
              }`}
            />

            {playing ? (
              /* Animated Dying Will Flame Icon */
              <svg
                viewBox="0 0 24 24"
                className={`h-4.5 w-4.5 ${!muted ? "reborn-flame-flicker" : ""}`}
                style={{ transform: `scale(${flameScale})` }}
                aria-hidden="true"
              >
                <path
                  d="M12 2.5c.6 3-1.2 4.5-1.8 6-.5 1.1-.1 2.1.7 2.7.2-1 .9-2 1.8-2.6-.2 2 1.6 3 2.3 4.9.8 2.1-.2 5.1-2.4 6.5-.9.6-1.9.9-3 .9-3.1 0-5.5-2.5-5.5-5.6 0-2.8 1.8-4.9 3.4-6.6C9.3 6.6 11.2 4.9 12 2.5Z"
                  fill="#fef08a"
                />
                <path
                  d="M11.6 11.6c.3 1.2-.5 2-.8 2.7-.3.9.2 2.1 1.2 2.4 1.1.3 2.2-.5 2.3-1.8.1-1.3-1-2.2-1.1-3.3-.5.5-1 .9-1.6 0Z"
                  fill="#ffffff"
                />
              </svg>
            ) : (
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="translate-x-[1px]"
                aria-hidden="true"
              >
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            )}
          </m.button>

          {/* Expand / Volume Drawer Trigger */}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label="Toggle music controls"
            className="flex items-center gap-2 rounded-full px-2 py-1 text-left transition-opacity hover:opacity-90"
          >
            {/* Mini 4-bar live spectrum */}
            <span
              aria-hidden="true"
              className="flex h-3.5 items-end gap-[2px]"
            >
              {[1, 3, 6, 9].map((barIdx, i) => {
                const level = bars[barIdx] ?? 0;
                const h =
                  playing && !muted
                    ? Math.max(22, Math.round(level * 100))
                    : [35, 65, 45, 75][i];
                return (
                  <span
                    key={barIdx}
                    className={`w-[2.5px] rounded-full transition-[height] duration-75 ${
                      playing && !muted ? "bg-amber-400" : "bg-stone-400/70"
                    }`}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </span>

            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-[11px] font-semibold tracking-tight">
                {playing
                  ? mode === "melody"
                    ? currentTrack.shortTitle
                    : currentTrack.lofiShortTitle
                  : track === "88"
                    ? "88 · Reborn"
                    : lang === "en"
                      ? "Reborn Melody"
                      : "เมโลดี้รีบอร์น"}
              </span>
              <span
                className={`font-mono text-[9.5px] ${
                  playing ? "text-amber-300/85" : "text-stone-500"
                }`}
              >
                {playing
                  ? muted
                    ? "Muted"
                    : `Vol ${volPercent}%`
                  : lang === "en"
                    ? "Click to play"
                    : "กดเพื่อเปิดเพลง"}
              </span>
            </span>

            {/* Chevron */}
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`transition-transform duration-200 ${
                expanded ? "rotate-180" : ""
              } ${playing ? "text-amber-300/80" : "text-stone-500"}`}
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
