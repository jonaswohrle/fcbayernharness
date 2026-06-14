import type { EditorialPhase } from "@/lib/editorial";
import { PHASE_META } from "@/lib/editorial";
import { cn } from "@/lib/utils";

interface PhaseStyle {
  /** Soft tinted chip background (token color at low opacity). */
  readonly bg: string;
  /** Foreground / label text color. */
  readonly fg: string;
  /** Status-dot background. */
  readonly dot: string;
  /** Left-accent border color (used by the queue rows). */
  readonly border: string;
}

/**
 * Transfermarkt-coded chip palette. Each phase maps to existing `--tm-*` tokens
 * (soft tints use the token at low opacity) so the desk's queue, timeline, and
 * headers stay perfectly consistent.
 *  drafting → grey · awaiting_review → blue · revising → amber (pulse)
 *  changes_requested → red · approved/published → green
 *
 * NOTE: class strings are written out in full (not composed at runtime) so the
 * Tailwind compiler can see every utility.
 */
const PHASE_STYLE: Record<EditorialPhase, PhaseStyle> = {
  drafting: {
    bg: "bg-[var(--tm-table-header-bg)]",
    fg: "text-[var(--tm-text-muted)]",
    dot: "bg-[var(--tm-text-muted)]",
    border: "border-l-[var(--tm-text-muted)]",
  },
  awaiting_review: {
    bg: "bg-[var(--tm-blue)]/10",
    fg: "text-[var(--tm-blue)]",
    dot: "bg-[var(--tm-blue)]",
    border: "border-l-[var(--tm-blue)]",
  },
  revising: {
    bg: "bg-[var(--tm-amber)]/12",
    fg: "text-[var(--tm-amber)]",
    dot: "bg-[var(--tm-amber)]",
    border: "border-l-[var(--tm-amber)]",
  },
  changes_requested: {
    bg: "bg-[var(--tm-red)]/10",
    fg: "text-[var(--tm-red)]",
    dot: "bg-[var(--tm-red)]",
    border: "border-l-[var(--tm-red)]",
  },
  approved: {
    bg: "bg-[var(--tm-value-up)]/12",
    fg: "text-[var(--tm-value-up)]",
    dot: "bg-[var(--tm-value-up)]",
    border: "border-l-[var(--tm-value-up)]",
  },
  published: {
    bg: "bg-[var(--tm-value-up)]/14",
    fg: "text-[var(--tm-value-up)]",
    dot: "bg-[var(--tm-value-up)]",
    border: "border-l-[var(--tm-value-up)]",
  },
  unknown: {
    bg: "bg-[var(--tm-table-header-bg)]",
    fg: "text-[var(--tm-text-muted)]",
    dot: "bg-[var(--tm-text-muted)]",
    border: "border-l-[var(--tm-text-muted)]",
  },
};

export function phaseStyleFor(phase: EditorialPhase): PhaseStyle {
  return PHASE_STYLE[phase] ?? PHASE_STYLE.unknown;
}

export function PhaseChip({
  phase,
  size = "md",
}: {
  readonly phase: EditorialPhase;
  readonly size?: "sm" | "md";
}) {
  const style = phaseStyleFor(phase);
  const meta = PHASE_META[phase];
  const working = meta.working;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm font-semibold uppercase tracking-wide",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]",
        style.bg,
        style.fg,
      )}
    >
      <span className="relative flex" aria-hidden>
        {working ? (
          <span className={cn("absolute inline-flex size-2 animate-ping rounded-full opacity-75", style.dot)} />
        ) : null}
        <span className={cn("relative inline-flex size-2 rounded-full", style.dot)} />
      </span>
      {meta.label}
    </span>
  );
}
