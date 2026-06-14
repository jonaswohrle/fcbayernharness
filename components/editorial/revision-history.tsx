"use client";

import { cn } from "@/lib/utils";
import { AuthorBadge } from "./author-badge";
import type { RevisionView } from "./types";

/**
 * Vertical timeline of every revision, newest first. Selecting a revision opens
 * its diff (the parent switches to the Diff tab focused on that revision).
 */
export function RevisionHistory({
  revisions,
  selectedRevisionId,
  onSelect,
}: {
  readonly revisions: readonly RevisionView[];
  readonly selectedRevisionId: string | null;
  readonly onSelect: (revisionId: string) => void;
}) {
  if (revisions.length === 0) {
    return (
      <p className="text-[13px] text-[var(--tm-text-muted)]">
        No revisions yet.
      </p>
    );
  }

  const ordered = [...revisions].sort((a, b) => b.revNumber - a.revNumber);

  return (
    <ol className="relative space-y-0">
      {ordered.map((rev, i) => {
        const selected = rev.id === selectedRevisionId;
        const isLast = i === ordered.length - 1;
        return (
          <li key={rev.id} className="relative flex gap-3 pb-4">
            {/* Spine */}
            {!isLast ? (
              <span
                className="absolute top-6 left-[11px] h-full w-px bg-[var(--tm-border)]"
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 font-bold text-[11px] tabular-nums",
                selected
                  ? "border-[var(--tm-blue)] bg-[var(--tm-blue)] text-white"
                  : "border-[var(--tm-border)] bg-[var(--tm-box-bg)] text-[var(--tm-navy)]",
              )}
            >
              {rev.revNumber}
            </span>
            <button
              type="button"
              onClick={() => onSelect(rev.id)}
              className={cn(
                "flex-1 rounded-sm border border-[var(--tm-border)] px-3 py-2 text-left transition-colors",
                "hover:bg-[var(--tm-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)]",
                selected ? "bg-[var(--tm-row-hover)]" : "bg-[var(--tm-box-bg)]",
              )}
            >
              <div className="flex items-center gap-2">
                <AuthorBadge author={rev.author} />
                {rev.createdAt ? (
                  <span className="ml-auto text-[11px] text-[var(--tm-text-muted)]">
                    {new Date(rev.createdAt).toLocaleString()}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-[13px] leading-snug text-[var(--tm-text)]">
                {rev.changeSummary ?? "(no summary)"}
              </p>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
