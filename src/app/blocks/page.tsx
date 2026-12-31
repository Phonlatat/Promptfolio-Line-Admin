import type { Metadata } from "next";
import FadeUp from "@/components/FadeUp";
import BlocksBrowser from "@/components/BlocksBrowser";
import { T } from "@/components/T";
import { getCachedBlocks } from "@/lib/queries";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Blocks",
  description: "Engineering notes, technical insights, and short thoughts.",
};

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
            <T k="blocks.sub" />
          </p>
        </FadeUp>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <BlocksBrowser blocks={blocks} />
      </section>
    </div>
  );
}
