import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/harness/shared";
import { THESIS, PROBLEM_FRAMING } from "@/lib/story";
import { SKILLS, SEMANTIC, PERSONA_ORDER } from "@/lib/harness-registry";

/**
 * Opening band — the thesis the whole page argues, in the light product theme.
 * Sets up the convergence diagram that follows: many agents, one harness.
 */
export function HarnessHero() {
  const stats: { value: string; label: string }[] = [
    { value: String(PERSONA_ORDER.length), label: "agents today" },
    { value: String(Object.keys(SKILLS).length), label: "reusable skills" },
    { value: String(Object.keys(SEMANTIC).length), label: "semantic files" },
    { value: "1", label: "shared harness" },
  ];

  return (
    <section className="relative overflow-hidden border-b border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      <div className="hx-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full px-4 py-16 sm:px-6 lg:px-8 md:py-24">
        <Eyebrow tone="navy">Transfermarkt · the football harness</Eyebrow>

        <h1 className="mt-5 max-w-5xl text-balance font-bold tracking-tight text-[clamp(2.2rem,5.4vw,4rem)] leading-[1.02] text-[var(--tm-navy)]">
          One harness,{" "}
          <span className="text-[var(--tm-text-muted)]">many agents.</span>
        </h1>

        <p className="mt-6 max-w-3xl text-pretty text-[15px] leading-relaxed text-[var(--tm-text-muted)] sm:text-lg">
          {THESIS.oneLiner}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="#harness-run"
            className="inline-flex items-center gap-2 rounded-sm bg-[var(--tm-navy)] px-4 py-2.5 font-bold text-[13px] uppercase tracking-wide text-white shadow-[var(--tm-shadow-sm)] transition-colors hover:bg-[var(--tm-navy-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
          >
            See the harness run
            <ArrowRight className="size-4" />
          </a>
          <a
            href="#primitives"
            className="inline-flex items-center gap-2 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-4 py-2.5 font-bold text-[13px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:border-[var(--tm-navy)] hover:bg-[var(--tm-navy-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
          >
            The technology
          </a>
        </div>

        <div className="mt-12 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-4 py-3 shadow-[var(--tm-shadow-xs)]"
            >
              <div className="font-bold tabular-nums text-3xl leading-none tracking-tight text-[var(--tm-navy)]">
                {s.value}
              </div>
              <div className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--tm-text-muted)]">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* The anti-pattern — a quiet aside that motivates the thesis. */}
        <div className="mt-10 w-full rounded-sm border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-red)] bg-[var(--tm-box-bg)] px-4 py-3.5 shadow-[var(--tm-shadow-xs)]">
          <p className="m-0 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-red)]">
            {PROBLEM_FRAMING.name}
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--tm-text)]">{PROBLEM_FRAMING.body}</p>
        </div>
      </div>
    </section>
  );
}
