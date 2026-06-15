// The self-driving-infrastructure chapter: the observe → detect → target → test
// → ship → repeat loop that lets the platform tune and heal itself over time.
import { Eye, Search, Crosshair, FlaskConical, GitPullRequest, ArrowRight, RefreshCw } from "lucide-react";
import { Chapter, ThroughLine } from "@/components/infra/chapter";
import { SoWhat } from "@/components/infra/shared";
import { SDI_LOOP, SDI_NOTE } from "@/lib/infra-story";

const STEP_ICON: Record<string, React.ReactNode> = {
  observe: <Eye className="size-4" />,
  investigate: <Search className="size-4" />,
  "root-cause": <Crosshair className="size-4" />,
  review: <FlaskConical className="size-4" />,
  pr: <GitPullRequest className="size-4" />,
};

/**
 * Chapter 06 — the self-driving future, and where the through-line closes: the
 * one-way street (code → infrastructure) becomes a loop (production → code).
 * The final chapter; the red thread fades out beneath it.
 */
export function SelfDrivingSection() {
  return (
    <Chapter
      n="06"
      id="self-driving"
      eyebrowTone="navy"
      eyebrow="What's next"
      drives="Less time on ops"
      drivesDir="down"
      title="Infrastructure that watches, learns, and fixes itself."
      lead="The through-line so far has been one-way: code defines infrastructure. The next step closes the loop — production teaches the code. Vercel Agent takes the night shift so your team owns the product, not the pager."
      last
    >
      <ThroughLine>code → infrastructure → production → back to code</ThroughLine>

      <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--tm-border)] px-4 py-2.5">
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
            The production → code feedback loop
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--tm-text-muted)]">
            <RefreshCw className="ix-orbit size-3 text-[var(--tm-link)]" aria-hidden />
            continuous
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LoopEnd label="Your code" sub="SvelteKit + commits" />
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wide text-[var(--tm-link)]">
              Vercel Agent
            </span>
            <LoopEnd label="Production" sub="real users, real traffic" />
          </div>

          <div className="relative">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--tm-box-bg)] to-transparent"
          />
          <div className="mt-4 flex items-stretch gap-2 overflow-x-auto pb-1">
            {SDI_LOOP.map((step, i) => (
              <div key={step.id} className="flex items-stretch gap-2">
                <div
                  className="flex w-40 shrink-0 flex-col rounded-sm border px-3 py-3"
                  style={{
                    borderColor: step.id === "pr" ? "var(--tm-blue)" : "var(--tm-border)",
                    background: step.id === "pr" ? "var(--tm-accent-soft)" : "var(--tm-box-bg)",
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-sm bg-[var(--tm-navy)] text-white" aria-hidden>
                      {STEP_ICON[step.id]}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[var(--tm-text-muted)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </span>
                  <span className="mt-2 text-[13px] font-bold leading-tight text-[var(--tm-navy)]">{step.title}</span>
                  <span className="mt-1 text-[11.5px] leading-snug text-[var(--tm-text-muted)]">{step.blurb}</span>
                </div>
                {i < SDI_LOOP.length - 1 ? (
                  <div className="flex shrink-0 items-center" aria-hidden>
                    <ArrowRight className="size-4 text-[var(--tm-text-muted)]" />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-sm border border-dashed border-[var(--tm-blue)] bg-[var(--tm-accent-soft)] px-3 py-2">
            <RefreshCw className="size-4 shrink-0 text-[var(--tm-link)]" aria-hidden />
            <p className="m-0 text-[12.5px] font-semibold text-[var(--tm-text)]">
              The PR flows back into your code — every incident makes the next deploy stronger.
              <span className="ml-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-[var(--tm-link)]">
                human approval, always
              </span>
            </p>
          </div>
        </div>
      </div>

      <SoWhat className="mt-6">{SDI_NOTE}</SoWhat>
    </Chapter>
  );
}

function LoopEnd({ label, sub }: { readonly label: string; readonly sub: string }) {
  return (
    <div className="flex items-center gap-3 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-2">
      <span className="leading-tight">
        <span className="block text-[13px] font-bold text-[var(--tm-navy)]">{label}</span>
        <span className="block text-[11px] text-[var(--tm-text-muted)]">{sub}</span>
      </span>
    </div>
  );
}
