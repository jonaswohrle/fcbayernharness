"use client";

/**
 * Toggle between the two answer modes. "Customer" renders clean, fan-facing
 * answers; "Demo" additionally surfaces the provenance panel (semantic refs,
 * infra pipeline, executed SQL) so a viewer can see how the agent worked. The
 * mode is forwarded to the agent via `clientContext` and read by the demo views.
 */
import { cn } from "@/lib/utils";

export type AnswerMode = "customer" | "demo";

const MODES: ReadonlyArray<{ id: AnswerMode; label: string; hint: string }> = [
  { id: "customer", label: "Customer", hint: "Clean, fan-facing answers" },
  { id: "demo", label: "Demo", hint: "Explains how the agent did it" },
];

export function ModeToggle({
  mode,
  onChange,
}: {
  readonly mode: AnswerMode;
  readonly onChange: (mode: AnswerMode) => void;
}) {
  return (
    <div
      className="inline-flex items-center overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] text-[11px]"
      role="tablist"
      aria-label="Answer mode"
    >
      {MODES.map((m, i) => {
        const active = m.id === mode;
        return (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={m.hint}
            onClick={() => onChange(m.id)}
            className={cn(
              "px-2.5 py-1.5 font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)] sm:px-3",
              i > 0 && "border-l border-[var(--tm-border)]",
              active
                ? "bg-[var(--tm-navy)] text-white"
                : "text-[var(--tm-navy)] hover:bg-[var(--tm-table-header-bg)]",
            )}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
