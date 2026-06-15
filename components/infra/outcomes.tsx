// The outcomes band on /infrastructure: a compact row of the headline wins
// (cost, performance, reliability, …) summarizing the payoff before the chapters.
import { TrendingDown, TrendingUp, PiggyBank, Gauge, Wrench, Rocket, ShieldCheck, ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/infra/shared";
import { OUTCOMES, OUTCOMES_INTRO, type Outcome } from "@/lib/infra-story";

const ICON: Record<Outcome["id"], React.ReactNode> = {
  cost: <PiggyBank className="size-5" />,
  performance: <Gauge className="size-5" />,
  ops: <Wrench className="size-5" />,
  velocity: <Rocket className="size-5" />,
  security: <ShieldCheck className="size-5" />,
};

/**
 * The business frame, placed directly under the hero. Five outcomes the
 * migration drives — each measured from Transfermarkt's current self-stitched
 * Frankfurt setup — so the whole page reads as outcomes first, architecture
 * second. Each card anchors to the chapter that proves it.
 */
export function OutcomesBand() {
  return (
    <section id="outcomes" className="border-t border-[var(--tm-border)] bg-[var(--tm-navy-soft)]">
      <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 md:py-20">
        <div className="max-w-3xl">
          <Eyebrow tone="navy">{OUTCOMES_INTRO.eyebrow}</Eyebrow>
          <h2 className="mt-3 text-balance font-bold tracking-tight text-[clamp(1.55rem,3.2vw,2.35rem)] leading-[1.1] text-[var(--tm-navy)]">
            {OUTCOMES_INTRO.title}
          </h2>
          <p className="mt-4 max-w-2xl text-pretty text-[15px] leading-relaxed text-[var(--tm-text-muted)] sm:text-base">
            {OUTCOMES_INTRO.lead}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OUTCOMES.map((o) => (
            <a
              key={o.id}
              href={o.anchor}
              className="group flex flex-col rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)] transition-[border-color,box-shadow,transform] duration-[var(--tm-duration-base)] hover:-translate-y-0.5 hover:border-[var(--tm-navy)] hover:shadow-[var(--tm-shadow-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-[var(--tm-navy)] text-white" aria-hidden>
                  {ICON[o.id]}
                </span>
                <span className="min-w-0 flex-1 text-[15px] font-bold leading-tight text-[var(--tm-navy)]">{o.label}</span>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-[#eef6ee] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wide text-[#1c7d1c]"
                  aria-hidden
                >
                  {o.dir === "down" ? <TrendingDown className="size-3" /> : <TrendingUp className="size-3" />}
                  {o.metric}
                </span>
              </div>

              <div className="mt-3.5 space-y-2 border-t border-[var(--tm-cell-border)] pt-3">
                <p className="m-0 text-[12px] leading-snug text-[var(--tm-text-muted)]">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-text-muted)]">Today</span>{" "}
                  {o.from}
                </p>
                <p className="m-0 text-[12.5px] font-semibold leading-snug text-[var(--tm-text)]">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-link)]">With Vercel</span>{" "}
                  {o.to}
                </p>
              </div>

              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--tm-link)]">
                See how
                <ArrowRight className="size-3 transition-transform duration-[var(--tm-duration-base)] group-hover:translate-x-0.5" aria-hidden />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
