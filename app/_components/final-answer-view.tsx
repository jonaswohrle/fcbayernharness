"use client";

import { CopyIcon, LayoutDashboardIcon, RefreshCwIcon } from "lucide-react";
import { useRef, useState } from "react";
import { DemoInsightPanel } from "@/app/_components/demo-insight-panel";
import { ChartGrid } from "@/components/charts/chart-renderer";
import { AnswerCards, SquadTable } from "@/components/football/football-cards";
import { MessageResponse } from "@/components/ai-elements/message";
import { Button } from "@/components/ui/button";
import type { AnswerMode } from "@/app/_components/mode-toggle";
import type { FinalAnswerPayload } from "@/lib/final-answer";
import { cn } from "@/lib/utils";
import { hasDashboardVisuals, useCanvas } from "./canvas-context";

function ConfidenceBadge({ confidence }: { readonly confidence: FinalAnswerPayload["confidence"] }) {
  return (
    <span
      className={cn(
        "ml-auto px-2 py-0.5 font-bold text-[10px] uppercase tracking-wide text-white",
        confidence === "high"
          ? "bg-[var(--tm-value-up)]"
          : confidence === "medium"
            ? "bg-[var(--tm-blue)]"
            : "bg-[var(--tm-value-down)]",
      )}
    >
      {confidence} confidence
    </span>
  );
}

function KeyObservations({ observations }: { readonly observations: readonly string[] }) {
  if (observations.length === 0) return null;
  return (
    <div className="border border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      <h4 className="bg-[var(--tm-navy)] px-3 py-1.5 font-bold text-[11px] uppercase tracking-wide text-white">
        Key observations
      </h4>
      <ul className="list-disc space-y-1 py-2.5 pr-3 pl-7 text-[12px]">
        {observations.map((obs, i) => (
          <li key={i}>{obs}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The CHAT-side view of a finalized answer. It is deliberately concise: the
 * prose answer plus, when the turn produced visual blocks (charts / table /
 * cards), a compact affordance that focuses the canvas where those blocks live.
 * Visuals never render here — they have exactly one home, the canvas — so the
 * conversation and the canvas can no longer show the same thing twice.
 */
export function FinalAnswerView({
  payload,
  mode,
  onRegenerate,
  canRegenerate,
  dashboardId,
}: {
  readonly payload: FinalAnswerPayload;
  readonly mode: AnswerMode;
  readonly onRegenerate?: () => void;
  readonly canRegenerate?: boolean;
  /** Stable id used to register/focus this answer's dashboard in the canvas. */
  readonly dashboardId: string;
}) {
  const [copied, setCopied] = useState(false);
  const { showItem } = useCanvas();
  const visuals = hasDashboardVisuals(payload);

  // Keep the latest payload in a ref so the "Open" affordance always focuses the
  // freshest dashboard. The canvas push itself is owned centrally by ChatPane
  // (a single source of truth), so this view never calls showItem on mount —
  // that double-push was a flicker source.
  const latest = useRef({ payload, mode, title: deriveTitle(payload) });
  latest.current = { payload, mode, title: deriveTitle(payload) };

  const copyAnswer = async () => {
    await navigator.clipboard.writeText(payload.answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const focusDashboard = () => {
    showItem(
      {
        type: "dashboard",
        id: dashboardId,
        title: latest.current.title,
        payload: latest.current.payload,
        mode: latest.current.mode,
      },
      { openDrawer: true },
    );
  };

  return (
    <div className="space-y-3">
      {/* The full answer prose lives in the canvas alongside the visuals, so the
          chat never echoes it. Prose-only answers (no visuals) keep their text
          here, since the canvas isn't used for them. */}
      {visuals ? null : <MessageResponse>{payload.answer}</MessageResponse>}

      {visuals ? (
        <button
          type="button"
          onClick={focusDashboard}
          className="group tm-fade-in flex w-full items-center gap-3 border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-blue)] bg-[var(--tm-box-bg)] px-3 py-2.5 text-left shadow-[var(--tm-shadow-xs)] transition-[background-color,box-shadow] duration-[var(--tm-duration-base)] hover:bg-[var(--tm-row-hover)] hover:shadow-[var(--tm-shadow-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
        >
          <span className="flex size-8 shrink-0 items-center justify-center bg-[var(--tm-navy)] text-white">
            <LayoutDashboardIcon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[13px] text-[var(--tm-navy)]">
              Dashboard ready — shown in canvas
            </span>
            <span className="block truncate text-[11px] text-[var(--tm-text-muted)]">
              {latest.current.title}
            </span>
          </span>
          <span className="shrink-0 font-bold text-[11px] uppercase tracking-wide text-[var(--tm-link)] group-hover:underline">
            Open →
          </span>
        </button>
      ) : (
        <>
          <KeyObservations observations={payload.keyObservations} />
          {mode === "demo" ? <DemoInsightPanel payload={payload} /> : null}
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void copyAnswer()} size="sm" variant="ghost" type="button">
          <CopyIcon className="size-3.5" />
          {copied ? "Copied" : "Copy"}
        </Button>
        {canRegenerate && onRegenerate ? (
          <Button onClick={onRegenerate} size="sm" variant="ghost" type="button">
            <RefreshCwIcon className="size-3.5" />
            Regenerate
          </Button>
        ) : null}
        <ConfidenceBadge confidence={payload.confidence} />
      </div>
    </div>
  );
}

/**
 * The CANVAS-side composition of a dashboard answer. Renders the headline stat
 * cards + primary chart(s) + the detail table + key observations cohesively —
 * each block exactly once. In demo mode the "how this was built" panel sits in
 * the footer. This is the single home for the answer's visuals.
 */
export function DashboardCanvas({
  payload,
  mode,
}: {
  readonly payload: FinalAnswerPayload;
  readonly mode: AnswerMode;
}) {
  return (
    <div className="space-y-4">
      {payload.answer ? (
        <MessageResponse className="text-[13px]">{payload.answer}</MessageResponse>
      ) : null}

      {payload.cards.length > 0 ? <AnswerCards cards={payload.cards} /> : null}

      {payload.charts.length > 0 ? <ChartGrid charts={payload.charts} /> : null}

      {payload.table ? (
        <SquadTable
          columns={payload.table.columns}
          rows={payload.table.rows}
          title={payload.table.title}
        />
      ) : null}

      <KeyObservations observations={payload.keyObservations} />

      {mode === "demo" ? <DemoInsightPanel payload={payload} /> : null}
    </div>
  );
}

function deriveTitle(payload: FinalAnswerPayload): string {
  if (payload.table?.title) return payload.table.title;
  if (payload.charts[0]?.title) return payload.charts[0].title;
  const firstLine = payload.answer.split(/[.\n]/)[0]?.trim();
  if (firstLine && firstLine.length > 0) {
    return firstLine.length > 80 ? `${firstLine.slice(0, 77)}…` : firstLine;
  }
  return "Dashboard";
}

export function SuggestionChips({
  suggestions,
  onSelect,
  disabled,
}: {
  readonly suggestions: readonly { label: string; prompt: string }[];
  readonly onSelect: (prompt: string) => void;
  readonly disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {suggestions.map((s) => (
        <button
          key={s.label}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(s.prompt)}
          className="rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-1.5 font-semibold text-[11px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:border-[var(--tm-navy)] hover:bg-[var(--tm-navy)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)] disabled:opacity-50"
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

export function SourceCitations({
  sources,
}: {
  readonly sources: readonly { label: string; detail?: string }[];
}) {
  if (sources.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 pt-2">
      {sources.map((s, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 border border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--tm-text-muted)]"
          title={s.detail}
        >
          {s.label}
        </span>
      ))}
    </div>
  );
}
