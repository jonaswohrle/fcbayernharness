"use client";

/**
 * The tabbed article surface in the editorial canvas. Switches between Read (the
 * rendered article via ArtifactPane), Edit (inline human edit), Diff (a revision
 * against its predecessor) and History (the revision ledger). Owns only the tab
 * chrome; each tab delegates to its dedicated component.
 */
import { useMemo } from "react";
import { Eye, GitCompare, History, PenLine } from "lucide-react";
import { ArtifactPane } from "@/components/artifacts/artifact-pane";
import type { ArticlePayload } from "@/lib/artifacts";
import { cn } from "@/lib/utils";
import { ArticleEditor } from "./article-editor";
import { RevisionDiff } from "./revision-diff";
import { RevisionHistory } from "./revision-history";
import type { DraftDetail, ReaderTab } from "./types";

const TABS: ReadonlyArray<{ key: ReaderTab; label: string; Icon: typeof Eye }> = [
  { key: "read", label: "Read", Icon: Eye },
  { key: "edit", label: "Edit", Icon: PenLine },
  { key: "diff", label: "Diff", Icon: GitCompare },
  { key: "history", label: "History", Icon: History },
];

/**
 * Center pane: the article (Read), inline editor (Edit), revision diff (Diff),
 * and revision timeline (History). Read wraps the shared ArtifactPane so the
 * desk renders articles identically to the rest of the app.
 */
export function ArticleReader({
  detail,
  tab,
  onTabChange,
  diffRevisionId,
  onSelectRevision,
  working,
  onSaved,
}: {
  readonly detail: DraftDetail;
  readonly tab: ReaderTab;
  readonly onTabChange: (tab: ReaderTab) => void;
  readonly diffRevisionId: string | null;
  readonly onSelectRevision: (revisionId: string) => void;
  readonly working: boolean;
  readonly onSaved: () => void;
}) {
  const { draft, revisions } = detail;

  const diffTarget = useMemo(() => {
    if (revisions.length === 0) return null;
    const byId = diffRevisionId
      ? revisions.find((r) => r.id === diffRevisionId)
      : undefined;
    return byId ?? [...revisions].sort((a, b) => b.revNumber - a.revNumber)[0];
  }, [revisions, diffRevisionId]);

  const previousPayload: ArticlePayload | null = useMemo(() => {
    if (!diffTarget) return null;
    const prev = revisions.find((r) => r.revNumber === diffTarget.revNumber - 1);
    return prev ? prev.payload : null;
  }, [revisions, diffTarget]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab bar */}
      <div
        className="flex shrink-0 items-stretch gap-0.5 border-b border-[var(--tm-border)] bg-[var(--tm-strip-bg)] px-2 pt-2"
        role="tablist"
        aria-label="Article views"
      >
        {TABS.map(({ key, label, Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(key)}
              className={cn(
                "relative inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-[12px] uppercase tracking-wide transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)]",
                active ? "text-[var(--tm-navy)]" : "text-[var(--tm-text-muted)] hover:text-[var(--tm-navy)]",
              )}
            >
              <Icon className="size-3.5" />
              {label}
              {key === "history" && revisions.length > 0 ? (
                <span className="tabular-nums text-[var(--tm-text-muted)]">
                  ({revisions.length})
                </span>
              ) : null}
              {active ? (
                <span
                  className="absolute inset-x-1 bottom-0 h-[3px] bg-[var(--tm-blue-bright)]"
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {tab === "read" ? <ArtifactPane payload={draft.payload} /> : null}
        {tab === "edit" ? (
          <ArticleEditor
            draftId={draft.id}
            payload={draft.payload}
            disabled={working}
            onSaved={onSaved}
          />
        ) : null}
        {tab === "diff" ? (
          diffTarget ? (
            <RevisionDiff previous={previousPayload} current={diffTarget} />
          ) : (
            <p className="text-[13px] text-[var(--tm-text-muted)]">
              No revisions to diff yet.
            </p>
          )
        ) : null}
        {tab === "history" ? (
          <RevisionHistory
            revisions={revisions}
            selectedRevisionId={diffTarget?.id ?? null}
            onSelect={(id) => {
              onSelectRevision(id);
              onTabChange("diff");
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
