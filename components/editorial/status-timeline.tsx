"use client";

import { Check } from "lucide-react";
import type { EditorialPhase } from "@/lib/editorial";
import { cn } from "@/lib/utils";

interface Step {
  readonly key: string;
  readonly label: string;
}

const STEPS: readonly Step[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

function activeIndex(phase: EditorialPhase): number {
  switch (phase) {
    case "drafting":
      return 0;
    case "awaiting_review":
    case "revising":
    case "changes_requested":
      return 1;
    case "approved":
    case "published":
      return 2;
    default:
      return 0;
  }
}

/** Horizontal stepper for the draft's position in the editorial pipeline. */
export function StatusTimeline({ phase }: { readonly phase: EditorialPhase }) {
  const current = activeIndex(phase);
  const done = phase === "published";

  return (
    <ol className="flex items-center" aria-label="Editorial pipeline status">
      {STEPS.map((step, i) => {
        const isDone = i < current || (i === current && done);
        const isActive = i === current && !done;
        return (
          <li key={step.key} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border-2 font-bold text-[11px] tabular-nums",
                  isActive
                    ? "border-[var(--tm-blue)] bg-[var(--tm-blue)] text-white"
                    : isDone
                      ? "border-[var(--tm-value-up)] bg-[var(--tm-value-up)] text-white"
                      : "border-[var(--tm-border)] bg-transparent text-[var(--tm-text-muted)]",
                )}
              >
                {isDone ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "font-semibold text-[12px] uppercase tracking-wide",
                  isActive
                    ? "text-[var(--tm-navy)]"
                    : isDone
                      ? "text-[var(--tm-value-up)]"
                      : "text-[var(--tm-text-muted)]",
                )}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 ? (
              <span
                className={cn(
                  "mx-2 h-px flex-1",
                  i < current ? "bg-[var(--tm-value-up)]" : "bg-[var(--tm-border)]",
                )}
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
