"use client";

import type { EveDynamicToolPart } from "eve/react";
import {
  BarChart3Icon,
  BookOpenIcon,
  CheckIcon,
  DatabaseIcon,
  FileSearchIcon,
  Loader2Icon,
  PenLineIcon,
  SaveIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { cn } from "@/lib/utils";

/**
 * Maps a raw tool name to the human, intention-revealing phase it represents.
 * This is what turns a wall of `query_database` / `create_chart` / `bash` rows
 * into a legible "Querying database → Building chart → Composing the answer"
 * narrative while the agent works.
 */
export function describeToolStep(toolName: string): { label: string; icon: LucideIcon } {
  const name = toolName.toLowerCase();

  if (name.includes("finalize")) return { label: "Composing the answer", icon: PenLineIcon };
  if (name.includes("query_database") || name.includes("query") || name.includes("sql")) {
    return { label: "Querying database", icon: DatabaseIcon };
  }
  if (name.includes("create_chart") || name.includes("chart")) {
    return { label: "Building chart", icon: BarChart3Icon };
  }
  if (name.includes("load_skill") || name.includes("skill")) {
    return { label: "Loading skills", icon: BookOpenIcon };
  }
  if (
    name.includes("bash") ||
    name.includes("run") ||
    name.includes("grep") ||
    name.includes("read") ||
    name.includes("cat") ||
    name.includes("file") ||
    name.includes("ls") ||
    name.includes("find")
  ) {
    return { label: "Reading the semantic layer", icon: FileSearchIcon };
  }
  if (
    name.includes("save") ||
    name.includes("publish") ||
    name.includes("create_article") ||
    name.includes("update_article") ||
    name.includes("revision") ||
    name.includes("digest") ||
    name.includes("watchlist") ||
    name.includes("report") ||
    name.includes("draft") ||
    name.includes("headline") ||
    name.includes("dek") ||
    name.includes("quote") ||
    name.includes("source")
  ) {
    return { label: "Saving…", icon: SaveIcon };
  }
  // Fall back to a humanized version of the tool name.
  const humanized = toolName
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
  return { label: humanized || "Working", icon: WrenchIcon };
}

export type StepStatus = "done" | "active" | "error" | "pending";

export type ProgressStep = {
  readonly key: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly status: StepStatus;
};

function partStatus(part: EveDynamicToolPart): StepStatus {
  switch (part.state) {
    case "output-available":
    case "output-denied":
      return "done";
    case "output-error":
      return "error";
    default:
      return "active";
  }
}

/**
 * Derive an ordered, de-duplicated progress trail from the tool parts of a
 * single (assistant) turn. Consecutive calls that map to the same phase collapse
 * into one step so repeated `query_database` calls read as one "Querying
 * database" phase rather than five identical rows.
 */
export function deriveToolSteps(parts: readonly EveDynamicToolPart[]): ProgressStep[] {
  const steps: ProgressStep[] = [];
  for (const part of parts) {
    const { label, icon } = describeToolStep(part.toolName);
    const status = partStatus(part);
    const prev = steps[steps.length - 1];
    if (prev && prev.label === label) {
      // Merge: an active/error call dominates a previously-done phase.
      const merged: StepStatus =
        status === "error" || prev.status === "error"
          ? "error"
          : status === "active" || prev.status === "active"
            ? "active"
            : "done";
      steps[steps.length - 1] = { ...prev, status: merged };
      continue;
    }
    steps.push({ key: `${label}-${steps.length}`, label, icon, status });
  }
  return steps;
}

function StepGlyph({ status, Icon }: { readonly status: StepStatus; readonly Icon: LucideIcon }) {
  if (status === "active") {
    return <Loader2Icon className="size-3.5 shrink-0 animate-spin text-[var(--tm-blue)]" />;
  }
  if (status === "error") {
    return (
      <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-[var(--tm-value-down)] text-white">
        <span className="text-[9px] font-bold leading-none">!</span>
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-[var(--tm-value-up)] text-white">
        <CheckIcon className="size-2.5" strokeWidth={3} />
      </span>
    );
  }
  return <Icon className="size-3.5 shrink-0 text-[var(--tm-text-muted)]" />;
}

/**
 * The live "working" indicator. Renders a tasteful, per-step progress trail
 * derived from tool activity: completed phases are checked and muted, the
 * current phase is accented and animated, and a thin indeterminate bar conveys
 * ongoing work. Replaces the old static spinner / raw tool-call wall.
 */
export function WorkingIndicator({
  steps,
  className,
}: {
  readonly steps: readonly ProgressStep[];
  readonly className?: string;
}) {
  const active = [...steps].reverse().find((s) => s.status === "active");
  const currentLabel = active?.label ?? steps[steps.length - 1]?.label ?? "Working";
  const doneCount = steps.filter((s) => s.status === "done").length;

  return (
    <div
      className={cn(
        "not-prose tm-fade-in w-full overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 px-3 pt-2.5">
        <span className="relative flex size-2.5 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--tm-blue)] opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-[var(--tm-blue)]" />
        </span>
        <Shimmer className="font-bold text-[12px] tracking-tight" duration={1.6}>
          {currentLabel}
        </Shimmer>
        {steps.length > 0 ? (
          <span className="ml-auto shrink-0 text-[11px] tabular-nums text-[var(--tm-text-muted)]">
            {doneCount}/{steps.length}
          </span>
        ) : null}
      </div>

      {/* Thin indeterminate progress line. */}
      <div className="tm-indeterminate-bar mx-3 mt-2 h-[2px] rounded-full bg-[var(--tm-table-header-bg)]" />

      {/* Phase trail — reads as "phase → phase → phase". */}
      {steps.length > 0 ? (
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 px-3 pb-2.5 pt-2.5">
          {steps.map((step, i) => (
            <li className="flex items-center gap-1.5" key={step.key}>
              {i > 0 ? (
                <span aria-hidden className="text-[var(--tm-border)]">
                  ›
                </span>
              ) : null}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-[11px] transition-colors",
                  step.status === "active"
                    ? "bg-[var(--tm-accent-soft)] font-bold text-[var(--tm-navy)]"
                    : step.status === "error"
                      ? "font-semibold text-[var(--tm-value-down)]"
                      : step.status === "done"
                        ? "font-medium text-[var(--tm-text-muted)]"
                        : "text-[var(--tm-text-muted)]/70",
                )}
              >
                <StepGlyph Icon={step.icon} status={step.status} />
                {step.label}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="px-3 pb-2.5 pt-2.5 text-[11px] text-[var(--tm-text-muted)]">
          Warming up the harness…
        </div>
      )}
    </div>
  );
}

/**
 * The pre-stream placeholder shown the instant a turn is submitted, before any
 * tool activity or tokens arrive — so the chat never looks frozen.
 */
export function WorkingPlaceholder({ label = "Thinking…" }: { readonly label?: string }) {
  return (
    <div
      className="not-prose tm-fade-in flex w-full items-center gap-2.5 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-2.5 shadow-[var(--tm-shadow-xs)]"
      role="status"
      aria-live="polite"
    >
      <span className="relative flex size-2.5 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--tm-blue)] opacity-60" />
        <span className="relative inline-flex size-2.5 rounded-full bg-[var(--tm-blue)]" />
      </span>
      <Shimmer className="font-bold text-[12px] tracking-tight" duration={1.6}>
        {label}
      </Shimmer>
    </div>
  );
}
