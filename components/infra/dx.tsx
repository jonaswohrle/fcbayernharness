// The developer-experience chapter of /infrastructure: how the preview-per-commit
// workflow (deploys, comments, instant rollbacks) tightens the iteration loop.
import {
  GitCommitHorizontal,
  Globe,
  MessageSquare,
  Rocket,
  ArrowRight,
  RotateCcw,
  FlaskConical,
  Gauge,
} from "lucide-react";
import { Chapter, ThroughLine } from "@/components/infra/chapter";
import { SoWhat, Label } from "@/components/infra/shared";
import { DX_STATS, DX_WORKFLOW, DX_SUPPORT, DX_NOTE } from "@/lib/infra-story";

const STEP_ICON: Record<string, React.ReactNode> = {
  push: <GitCommitHorizontal className="size-4" />,
  preview: <Globe className="size-4" />,
  review: <MessageSquare className="size-4" />,
  ship: <Rocket className="size-4" />,
};

const SUPPORT_ICON: Record<string, React.ReactNode> = {
  flags: <FlaskConical className="size-4" />,
  observability: <Gauge className="size-4" />,
};

/**
 * Chapter 05 — ship faster. The focal visual is the everyday deploy workflow
 * (commit → preview → review → ship), matching the page's other flow diagrams.
 * A clean equal-column stat row proves the speed, and two aligned cards cover
 * the capabilities around the loop. (No Turborepo — not relevant to SvelteKit.)
 */
export function DxSection() {
  return (
    <Chapter
      n="05"
      id="dx"
      eyebrow="Ship faster"
      drives="Ship more, more often"
      drivesDir="up"
      title="Ship faster, and feel it every day."
      lead="Every change gets a live URL the moment it's pushed, feedback happens on the real page, and any release can be undone in seconds. The platform that runs the product also makes building it a pleasure."
    >
      <ThroughLine>one platform → developer experience, for free</ThroughLine>

      {/* Focal: the commit → production workflow */}
      <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--tm-border)] px-4 py-2.5">
          <Label>Every change · commit → production</Label>
          <span className="font-mono text-[10.5px] text-[var(--tm-text-muted)]">automatic on every push</span>
        </div>

        <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-stretch">
          {DX_WORKFLOW.map((step, i) => (
            <div key={step.id} className="flex flex-col gap-2 sm:flex-1 sm:flex-row sm:items-stretch">
              <div
                className="flex flex-1 flex-col rounded-sm border px-3.5 py-3"
                style={{
                  borderColor: step.id === "ship" ? "var(--tm-blue)" : "var(--tm-border)",
                  background: step.id === "ship" ? "var(--tm-accent-soft)" : "var(--tm-box-bg)",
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
                <span className="mt-2 text-[13.5px] font-bold leading-tight text-[var(--tm-navy)]">{step.title}</span>
                <span className="mt-1 text-[11.5px] leading-snug text-[var(--tm-text-muted)]">{step.blurb}</span>
              </div>
              {i < DX_WORKFLOW.length - 1 ? (
                <div className="flex shrink-0 items-center justify-center sm:px-0.5" aria-hidden>
                  <ArrowRight className="size-4 rotate-90 text-[var(--tm-text-muted)] sm:rotate-0" />
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* rollback as a return affordance */}
        <div className="flex items-center gap-2 border-t border-dashed border-[var(--tm-border)] bg-[var(--tm-navy-soft)] px-4 py-2.5">
          <RotateCcw className="size-4 shrink-0 text-[var(--tm-link)]" aria-hidden />
          <p className="m-0 text-[12.5px] font-semibold text-[var(--tm-text)]">
            Instant rollback — every prior deploy is still live; promote a known-good one in seconds.
          </p>
        </div>
      </div>

      {/* Proof: three equal stats */}
      <div className="mt-4 grid grid-cols-1 divide-y divide-[var(--tm-border)] overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {DX_STATS.map((s) => (
          <div key={s.id} className="bg-[var(--tm-box-bg)] p-5">
            <span className="block font-bold tabular-nums tracking-tight text-[var(--tm-navy)] text-[clamp(1.7rem,3vw,2.3rem)] leading-none">
              {s.value}
            </span>
            <span className="mt-2 block text-[12.5px] leading-snug text-[var(--tm-text-muted)]">{s.label}</span>
            <span className="mt-2 inline-block font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-link)]">
              {s.source}
            </span>
          </div>
        ))}
      </div>

      {/* Two aligned support capabilities */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {DX_SUPPORT.map((f) => (
          <div key={f.id} className="flex items-start gap-3 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)]">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-[var(--tm-accent-soft)] text-[var(--tm-link)]" aria-hidden>
              {SUPPORT_ICON[f.id]}
            </span>
            <span>
              <span className="block text-[14px] font-bold text-[var(--tm-navy)]">{f.title}</span>
              <span className="mt-0.5 block text-[12.5px] leading-snug text-[var(--tm-text-muted)]">{f.blurb}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 max-w-2xl">
        <SoWhat>{DX_NOTE}</SoWhat>
      </div>
    </Chapter>
  );
}
