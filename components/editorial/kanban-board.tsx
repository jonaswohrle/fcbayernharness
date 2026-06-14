"use client";

import { Loader2 } from "lucide-react";
import type { EditorialPhase } from "@/lib/editorial";
import { PHASE_META } from "@/lib/editorial";
import { cn } from "@/lib/utils";
import { PhaseChip, phaseStyleFor } from "./phase-chip";
import type { DraftView } from "./types";

/**
 * The four editorial-phase columns of the desk's Kanban board. Each column is
 * keyed by a canonical {@link EditorialPhase} (label/colour come from
 * `PHASE_META`); the secondary phases the workflow can emit fold into the column
 * that reads best so no draft is ever lost:
 *   - `unknown`            → Drafting
 *   - `changes_requested`  → Revising (the agent is about to revise)
 *   - `approved`           → Published (approved, publish step pending/just ran)
 */
const COLUMNS: ReadonlyArray<{ readonly key: EditorialPhase; readonly absorbs: readonly EditorialPhase[] }> = [
  { key: "drafting", absorbs: ["unknown"] },
  { key: "awaiting_review", absorbs: [] },
  { key: "revising", absorbs: ["changes_requested"] },
  { key: "published", absorbs: ["approved"] },
];

function columnFor(phase: EditorialPhase): EditorialPhase {
  const col = COLUMNS.find((c) => c.key === phase || c.absorbs.includes(phase));
  return col ? col.key : "drafting";
}

/**
 * Top-accent colour for each column header. Written out in full (not composed
 * at runtime from `phaseStyleFor`) so the Tailwind compiler can see every
 * utility, matching the convention in `phase-chip.tsx`.
 */
const COLUMN_ACCENT: Record<EditorialPhase, string> = {
  drafting: "border-b-[var(--tm-text-muted)]",
  awaiting_review: "border-b-[var(--tm-blue)]",
  revising: "border-b-[var(--tm-amber)]",
  changes_requested: "border-b-[var(--tm-red)]",
  approved: "border-b-[var(--tm-value-up)]",
  published: "border-b-[var(--tm-value-up)]",
  unknown: "border-b-[var(--tm-text-muted)]",
};

/**
 * The Editorial Desk's review board: a column per editorial phase
 * (Drafting → Awaiting review → Revising → Published) fed by the live drafts
 * poll. It's a status board — phase is workflow-driven, so there's no
 * drag-to-change; clicking a card opens the chat + canvas detail split.
 */
export function KanbanBoard({
  queue,
  published,
  selectedId,
  onSelect,
  loading,
}: {
  readonly queue: readonly DraftView[];
  readonly published: readonly DraftView[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly loading: boolean;
}) {
  // Merge both feeds and bucket every draft into one of the four columns.
  const all = [...queue, ...published];
  const byColumn = new Map<EditorialPhase, DraftView[]>(COLUMNS.map((c) => [c.key, []]));
  for (const draft of all) {
    byColumn.get(columnFor(draft.phase))?.push(draft);
  }

  const empty = all.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {empty && loading ? (
        <p className="px-6 py-10 text-center text-[13px] text-[var(--tm-text-muted)]">
          Loading the editorial board…
        </p>
      ) : empty ? (
        <p className="px-6 py-10 text-center text-[13px] text-[var(--tm-text-muted)]">
          No drafts in the pipeline yet. Simulate a rumour to watch the agent draft, revise and
          publish.
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex h-full min-h-0 gap-px bg-[var(--tm-border)]">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.key}
              phase={col.key}
              drafts={byColumn.get(col.key) ?? []}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  phase,
  drafts,
  selectedId,
  onSelect,
}: {
  readonly phase: EditorialPhase;
  readonly drafts: readonly DraftView[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
}) {
  const meta = PHASE_META[phase];
  const style = phaseStyleFor(phase);
  // Newest-updated first so active work floats to the top of each column.
  const ordered = [...drafts].sort(
    (a, b) => timeOf(b.updatedAt ?? b.publishedAt) - timeOf(a.updatedAt ?? a.publishedAt),
  );

  return (
    <section
      aria-label={`${meta.label} column`}
      className="flex min-h-0 w-[78vw] shrink-0 flex-col bg-[var(--tm-body-bg)] sm:w-[300px]"
    >
      <header
        className={cn(
          "sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b-[2px] bg-[var(--tm-strip-bg)] px-3 py-2.5",
          COLUMN_ACCENT[phase],
        )}
      >
        <div className="flex items-center gap-1.5">
          <span className="relative flex" aria-hidden>
            {meta.working ? (
              <span className={cn("absolute inline-flex size-2 animate-ping rounded-full opacity-75", style.dot)} />
            ) : null}
            <span className={cn("relative inline-flex size-2 rounded-full", style.dot)} />
          </span>
          <h2 className="font-bold text-[12px] uppercase tracking-[0.08em] text-[var(--tm-navy)]">
            {meta.label}
          </h2>
        </div>
        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-sm bg-[var(--tm-table-header-bg)] px-1.5 py-0.5 font-bold text-[11px] tabular-nums text-[var(--tm-text-muted)]">
          {ordered.length}
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {ordered.length === 0 ? (
          <p className="mt-2 rounded-sm border border-dashed border-[var(--tm-border)] px-3 py-6 text-center text-[12px] text-[var(--tm-text-muted)]">
            {meta.published ? "Nothing published yet." : "No drafts here."}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {ordered.map((draft) => (
              <li key={draft.id}>
                <KanbanCard
                  draft={draft}
                  selected={draft.id === selectedId}
                  onSelect={() => onSelect(draft.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function KanbanCard({
  draft,
  selected,
  onSelect,
}: {
  readonly draft: DraftView;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const meta = PHASE_META[draft.phase];
  const style = phaseStyleFor(draft.phase);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group block w-full rounded-sm border border-[var(--tm-border)] border-l-[3px] bg-[var(--tm-box-bg)] p-2.5 text-left shadow-[var(--tm-shadow-xs)] transition-all",
        "hover:-translate-y-px hover:border-[var(--tm-blue)]/40 hover:bg-[var(--tm-row-hover)] hover:shadow-[var(--tm-shadow-sm)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)]",
        selected ? cn("bg-[var(--tm-row-hover)] ring-1 ring-[var(--tm-blue)]/40", style.border) : "border-l-transparent",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <PhaseChip phase={draft.phase} size="sm" />
        <span
          className="shrink-0 rounded-sm bg-[var(--tm-navy)] px-1.5 py-0.5 font-semibold text-[10px] tabular-nums text-white"
          title={`${draft.revCount} revision${draft.revCount === 1 ? "" : "s"}`}
        >
          rev {draft.revCount}
        </span>
      </div>

      <p className="mt-1.5 line-clamp-3 font-semibold text-[13px] leading-snug text-[var(--tm-navy)]">
        {draft.title || "Untitled draft"}
      </p>

      {meta.working ? (
        <p className={cn("mt-1.5 flex items-center gap-1.5 text-[11px] font-medium", style.fg)}>
          <Loader2 className="size-3 animate-spin" />
          {draft.phase === "revising" ? "Agent revising…" : "Agent drafting…"}
        </p>
      ) : (
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[var(--tm-text-muted)]">
          {draft.sourceRumorId ? (
            <span className="truncate" title={`From rumour ${draft.sourceRumorId}`}>
              from rumour
            </span>
          ) : null}
          {draft.sourceRumorId && timestampOf(draft) ? <span aria-hidden>·</span> : null}
          {timestampOf(draft) ? <span>{timestampOf(draft)}</span> : null}
        </p>
      )}
    </button>
  );
}

function timestampOf(draft: DraftView): string {
  if (draft.phase === "published" && draft.publishedAt) {
    return `Published ${relativeTime(draft.publishedAt)}`;
  }
  return draft.updatedAt ? relativeTime(draft.updatedAt) : "";
}

function timeOf(iso: string | null): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString();
}
