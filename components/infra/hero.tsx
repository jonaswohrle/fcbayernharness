// Opening hero of the /infrastructure narrative: states the infra thesis and
// previews the four outcomes (Global, Secure, Fast, Self-driving) the page proves.
import { ArrowRight, GitCommitHorizontal } from "lucide-react";
import { Eyebrow } from "@/components/infra/shared";
import { INFRA_THESIS } from "@/lib/infra-story";

const OUTCOMES = ["Global", "Secure", "Fast", "Self-driving"] as const;

/**
 * The opening beat. States the promise, then foreshadows the whole through-line
 * in one strip — one input (your code) becomes every outcome, automatically —
 * which the numbered chapters below then unpack one at a time.
 */
export function InfraHero() {
  return (
    <section className="relative overflow-hidden bg-[var(--tm-box-bg)]">
      <div aria-hidden className="ix-grid pointer-events-none absolute inset-0" />
      {/* a faint seed of the red thread, descending into chapter 01 */}
      <div className="relative mx-auto w-full max-w-5xl px-4 pt-20 pb-24 sm:px-6 md:pt-28 md:pb-32">
        <div className="ix-rise max-w-3xl">
          <Eyebrow>{INFRA_THESIS.eyebrow}</Eyebrow>
          <h1 className="mt-5 text-balance font-bold tracking-tight text-[clamp(2.3rem,5.4vw,4rem)] leading-[1.02] text-[var(--tm-navy)]">
            {INFRA_THESIS.headline}
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-[16px] leading-relaxed text-[var(--tm-text-muted)] sm:text-[17px]">
            {INFRA_THESIS.lead}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#shift"
              className="inline-flex items-center gap-2 rounded-sm bg-[var(--tm-navy)] px-4 py-2.5 font-semibold text-[13px] uppercase tracking-wide text-white shadow-[var(--tm-shadow-sm)] transition-colors hover:bg-[var(--tm-navy-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
            >
              Follow the thread
              <ArrowRight className="size-4" />
            </a>
            <a
              href="#fdi"
              className="inline-flex items-center gap-2 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-4 py-2.5 font-semibold text-[13px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:border-[var(--tm-navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
            >
              How it works
            </a>
          </div>
        </div>

        {/* The through-line, stated once: one input → every outcome */}
        <div
          className="ix-rise mt-14 flex flex-col gap-4 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-5 shadow-[var(--tm-shadow-xs)] sm:flex-row sm:items-center sm:gap-5"
          style={{ animationDelay: "120ms" }}
        >
          <span className="inline-flex shrink-0 items-center gap-2 rounded-sm bg-[var(--tm-navy)] px-3 py-2 font-mono text-[12px] font-semibold text-white">
            <GitCommitHorizontal className="size-4" aria-hidden />
            SvelteKit code
          </span>
          <span aria-hidden className="hidden items-center text-[var(--tm-text-muted)] sm:flex">
            <span className="h-px w-6" style={{ background: "var(--tm-red)", opacity: 0.5 }} />
            <ArrowRight className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {OUTCOMES.map((o) => (
              <span
                key={o}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-navy-soft)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--tm-navy)]"
              >
                <span aria-hidden className="inline-block size-1.5 rounded-full bg-[var(--tm-red)]" />
                {o}
              </span>
            ))}
            <span className="ml-auto hidden font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)] md:inline">
              built automatically
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
