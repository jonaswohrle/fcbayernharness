import Link from "next/link";
import { Sparkles, Check, ArrowRight } from "lucide-react";
import { Eyebrow, Label } from "@/components/infra/shared";
import { SVELTE_PARTNERSHIP, INFRA_CTA } from "@/lib/infra-story";

/**
 * The outro — deliberately off the numbered spine. After the six chapters end,
 * a partnership aside (the Svelte core team is at Vercel) leads into the closing
 * commitment band.
 */
export function SvelteClosing() {
  return (
    <>
      {/* Partnership aside */}
      <section id="svelte" className="border-y border-[var(--tm-border)] bg-[var(--tm-navy-soft)]">
        <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 md:py-20">
          <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]">
            <div className="grid grid-cols-1 gap-px md:grid-cols-[1fr_1fr]">
              <div className="p-6 sm:p-8">
                <Eyebrow tone="red">{SVELTE_PARTNERSHIP.eyebrow}</Eyebrow>
                <h2 className="mt-3 text-balance font-bold tracking-tight text-[clamp(1.5rem,3vw,2.1rem)] leading-[1.1] text-[var(--tm-navy)]">
                  {SVELTE_PARTNERSHIP.title}
                </h2>
                <p className="mt-4 text-[14.5px] leading-relaxed text-[var(--tm-text-muted)]">{SVELTE_PARTNERSHIP.body}</p>
                <span className="mt-5 inline-flex items-center gap-2 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-[var(--tm-navy)]">
                  <span className="text-[15px] font-bold tracking-tight text-[#ff3e00]">Svelte</span>
                  <span className="text-[var(--tm-text-muted)]">core team · at Vercel</span>
                </span>
              </div>

              <div className="bg-[var(--tm-navy-soft)] p-6 sm:p-8">
                <Label>Where we could co-innovate</Label>
                <ul className="mt-4 space-y-3">
                  {SVELTE_PARTNERSHIP.ideas.map((idea) => (
                    <li key={idea} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm bg-[var(--tm-navy)] text-white" aria-hidden>
                        <Check className="size-3.5" />
                      </span>
                      <span className="text-[14px] font-semibold leading-snug text-[var(--tm-text)]">{idea}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex items-center gap-2 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-2.5">
                  <Sparkles className="size-4 shrink-0 text-[var(--tm-link)]" aria-hidden />
                  <p className="m-0 text-[12.5px] leading-snug text-[var(--tm-text-muted)]">
                    A partnership, not a procurement: the framework can evolve around how Transfermarkt actually serves
                    fans.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing band */}
      <section className="relative overflow-hidden bg-[var(--tm-navy)]">
        <div aria-hidden className="ix-grid pointer-events-none absolute inset-0 opacity-[0.18]" />
        <div className="relative mx-auto w-full max-w-3xl px-4 py-20 text-center sm:px-6 md:py-28">
          <Eyebrow tone="blue" className="justify-center">
            The commitment
          </Eyebrow>
          <h2 className="mx-auto mt-4 max-w-2xl text-balance font-bold tracking-tight text-[clamp(1.9rem,4vw,2.9rem)] leading-[1.05] text-white">
            {INFRA_CTA.headline}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-[15px] leading-relaxed text-white/75 sm:text-base">
            {INFRA_CTA.body}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {INFRA_CTA.chips.map((c) => (
              <span
                key={c}
                className="rounded-sm border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-white"
              >
                {c}
              </span>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-sm bg-white px-4 py-2.5 font-semibold text-[13px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
            >
              Back to the app
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#shift"
              className="inline-flex items-center gap-2 rounded-sm border border-white/25 bg-transparent px-4 py-2.5 font-semibold text-[13px] uppercase tracking-wide text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
            >
              Replay the story
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
