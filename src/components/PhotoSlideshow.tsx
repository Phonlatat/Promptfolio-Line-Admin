"use client";

import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import { m } from "framer-motion";
import { useLang } from "@/components/LanguageProvider";

type Slide = { src: string; alt: string; caption: string };

const CARD_W = 276;
const CARD_H = Math.round(CARD_W * (4 / 3)); // 368
const STEP = CARD_W + 28; // 304

export default function PhotoSlideshow({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { t } = useLang();
  const n = slides.length;

  const [prevN, setPrevN] = useState(n);
  if (n !== prevN) {
    setPrevN(n);
    setActive(0);
  }

  const next = useCallback(() => {
    if (n > 0) setActive((p) => (p + 1) % n);
  }, [n]);
  const prev = useCallback(() => {
    if (n > 0) setActive((p) => (p - 1 + n) % n);
  }, [n]);

  useEffect(() => {
    if (paused || n <= 1) return;
    const id = setInterval(next, 4500);
    return () => clearInterval(id);
  }, [paused, next, n]);

  if (n === 0) {
    return (
      <div
        className="mx-auto flex max-w-6xl items-center justify-center rounded-2xl border border-[#e2dacb] bg-[#fbf9f5]"
        style={{ height: CARD_H }}
      >
        <p className="text-sm text-stone-400">
          {t("slideshow.empty")}
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Card track */}
      <div
        className="relative overflow-hidden"
        style={{ height: CARD_H + 16, perspective: 1100 }}
      >
        {slides.map((slide, i) => {
          let offset = i - active;
          if (offset > n / 2) offset -= n;
          if (offset < -n / 2) offset += n;

          const isActive = offset === 0;
          const isAdjacent = Math.abs(offset) === 1;
          const isVisible = Math.abs(offset) <= 2;

          return (
            <m.div
              key={`${slide.src}-${i}`}
              className={`absolute top-2 overflow-hidden rounded-2xl border ${
                isActive
                  ? "border-[#d3c5ad] shadow-[0_20px_50px_-18px_rgba(28,25,23,0.22)]"
                  : "border-[#e2dacb] cursor-pointer"
              }`}
              style={{
                width: CARD_W,
                height: CARD_H,
                left: "50%",
                marginLeft: -(CARD_W / 2),
                willChange: "transform, opacity",
              }}
              animate={{
                x: offset * STEP,
                scale: isActive ? 1 : isAdjacent ? 0.87 : 0.76,
                rotateY: offset * -10,
                opacity: isActive ? 1 : isAdjacent ? 0.58 : isVisible ? 0.16 : 0,
                zIndex: isActive ? 10 : isAdjacent ? 5 : 0,
              }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                if (offset === 1) next();
                if (offset === -1) prev();
              }}
            >
              <Image
                src={slide.src}
                alt={slide.alt || slide.caption || "Journey photo"}
                fill
                className="object-cover"
                sizes="276px"
                loading={isActive || isAdjacent ? "eager" : "lazy"}
              />

              <m.div
                className="absolute inset-0 bg-[#f6f2ea]"
                animate={{ opacity: isActive ? 0 : 0.32 }}
                transition={{ duration: 0.45 }}
              />

              <m.div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-900/55 via-transparent to-transparent"
                animate={{ opacity: isActive ? 1 : 0 }}
                transition={{ duration: 0.35 }}
              />

              <m.div
                className="pointer-events-none absolute bottom-4 left-4 right-4"
                animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 8 }}
                transition={{ duration: 0.38, delay: isActive ? 0.14 : 0 }}
              >
                <span className="inline-block rounded-lg bg-[#fbf9f5]/92 px-3 py-1.5 font-mono text-[11px] text-stone-700 shadow-sm backdrop-blur-sm">
                  {slide.caption}
                </span>
              </m.div>

              {isActive && !paused && n > 1 && (
                <m.div
                  key={active}
                  className="absolute bottom-0 left-0 h-[2px] bg-stone-100/80"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 4.5, ease: "linear" }}
                />
              )}
            </m.div>
          );
        })}
      </div>

      {/* Navigation arrows */}
      {n > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#dfd6c5] bg-[#fbf9f5]/95 text-stone-600 shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:border-stone-400 hover:text-stone-900 active:scale-95 sm:left-6"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#dfd6c5] bg-[#fbf9f5]/95 text-stone-600 shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:border-stone-400 hover:text-stone-900 active:scale-95 sm:right-6"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </>
      )}

      {/* Dot indicators */}
      <div className="mt-6 flex items-center justify-center gap-2">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Photo ${i + 1}`}
            className={`rounded-full transition-all duration-300 ${
              i === active
                ? "h-1.5 w-6 bg-stone-800"
                : "h-1.5 w-1.5 bg-[#d6cbb8] hover:bg-stone-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
