"use client";

import dynamic from "next/dynamic";

const PhotoSlideshow = dynamic(() => import("./PhotoSlideshow"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto flex h-[384px] max-w-6xl items-center justify-center px-6">
      <div className="h-[368px] w-[276px] animate-pulse rounded-2xl border border-[#e2dacb] bg-[#efe9dd]" />
    </div>
  ),
});

type Slide = { src: string; alt: string; caption: string };

export default function DynamicPhotoSlideshow({ slides }: { slides: Slide[] }) {
  return <PhotoSlideshow slides={slides} />;
}
