"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { useLang } from "@/components/LanguageProvider";

type GalleryPhoto = { id: string; src: string; alt: string; caption: string };

export default function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const { t } = useLang();

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + photos.length) % photos.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, photos.length]);

  if (photos.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-stone-400">
        {t("gallery.empty")}
      </p>
    );
  }

  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:auto-rows-[300px] md:grid-cols-3">
        {photos.map((photo, i) => {
          const isWide = i === 3;
          return (
            <m.button
              type="button"
              key={photo.id}
              onClick={() => setLightboxIdx(i)}
              className={`group relative overflow-hidden rounded-2xl border border-[#e2dacb] bg-[#efe9dd] text-left ${
                isWide ? "md:col-span-2" : ""
              } aspect-[3/4] md:aspect-auto`}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.55,
                delay: Math.min(i * 0.06, 0.35),
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <Image
                src={photo.src}
                alt={photo.alt || photo.caption || "Gallery photo"}
                fill
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                sizes="(max-width: 768px) 50vw, 33vw"
              />
              <div className="absolute inset-0 bg-stone-900/0 transition-colors duration-400 group-hover:bg-stone-900/20" />
              <div className="absolute bottom-0 left-0 right-0 translate-y-2 p-3 opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                <span className="inline-block rounded-lg bg-[#fbf9f5]/92 px-3 py-1.5 font-mono text-xs text-stone-700 shadow-sm backdrop-blur-sm">
                  {photo.caption || photo.alt}
                </span>
              </div>
            </m.button>
          );
        })}
      </div>

      {/* Clean Minimal Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/80 p-4 backdrop-blur-md sm:p-8"
          >
            <m.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e2dacb]/30 bg-[#fbf9f5] shadow-2xl"
            >
              <div className="relative h-[68vh] w-full bg-stone-950">
                <Image
                  src={activePhoto.src}
                  alt={activePhoto.alt || activePhoto.caption || "Photo preview"}
                  fill
                  className="object-contain"
                  sizes="90vw"
                />
              </div>
              <div className="flex items-center justify-between border-t border-[#e2dacb] bg-[#fbf9f5] px-5 py-3.5">
                <span className="font-mono text-xs text-stone-600">
                  {activePhoto.caption || activePhoto.alt}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((i) =>
                        i === null ? null : (i - 1 + photos.length) % photos.length
                      )
                    }
                    className="rounded-lg border border-[#dfd6c5] px-3 py-1 font-mono text-xs text-stone-600 hover:border-stone-500 hover:text-stone-900"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((i) =>
                        i === null ? null : (i + 1) % photos.length
                      )
                    }
                    className="rounded-lg border border-[#dfd6c5] px-3 py-1 font-mono text-xs text-stone-600 hover:border-stone-500 hover:text-stone-900"
                  >
                    Next →
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(null)}
                    className="rounded-lg bg-stone-900 px-3 py-1 font-mono text-xs text-[#f6f2ea] hover:bg-stone-800"
                  >
                    ESC
                  </button>
                </div>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
