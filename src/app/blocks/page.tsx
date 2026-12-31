import FadeUp from "@/components/FadeUp";
import BlocksBrowser from "@/components/BlocksBrowser";
import { getCachedBlocks } from "@/lib/queries";

export default async function BlocksPage() {
  const blocks = await getCachedBlocks();

  return (
    <div className="overflow-x-hidden">
      <section className="mx-auto max-w-6xl px-6 pb-12 pt-16">
        <FadeUp>
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-amber-800/80">
            {"// engineering_notes"}
          </p>
        </FadeUp>
        <FadeUp delay={0.07}>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-stone-900 md:text-5xl">
            Thoughts &amp; Notes
          </h1>
        </FadeUp>
        <FadeUp delay={0.13}>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-stone-500">
            สิ่งที่อยากแชร์ — ความคิด เทคนิค สิ่งที่เรียนรู้ และบันทึกระหว่างทางของการสร้างซอฟต์แวร์
          </p>
        </FadeUp>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <BlocksBrowser blocks={blocks} />
      </section>
    </div>
  );
}
