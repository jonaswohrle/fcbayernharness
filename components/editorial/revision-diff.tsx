"use client";

import { diffArticlePayloads, type DiffSegment } from "@/lib/diff";
import type { ArticlePayload } from "@/lib/artifacts";
import { AuthorBadge } from "./author-badge";
import type { RevisionView } from "./types";

/**
 * Field-level + word-level before/after diff for one revision against its
 * predecessor. Inserts render green, deletions red-strikethrough.
 */
export function RevisionDiff({
  previous,
  current,
}: {
  readonly previous: ArticlePayload | null;
  readonly current: RevisionView;
}) {
  const diffs = diffArticlePayloads(previous, current.payload);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--tm-border)] pb-3">
        <span className="font-bold text-[13px] text-[var(--tm-navy)]">
          Revision {current.revNumber}
        </span>
        <AuthorBadge author={current.author} />
        {current.changeSummary ? (
          <span className="text-[13px] text-[var(--tm-text)]">
            {current.changeSummary}
          </span>
        ) : null}
        {current.createdAt ? (
          <span className="ml-auto text-[11px] text-[var(--tm-text-muted)]">
            {new Date(current.createdAt).toLocaleString()}
          </span>
        ) : null}
      </header>

      {diffs.length === 0 ? (
        <p className="text-[13px] text-[var(--tm-text-muted)]">
          {previous
            ? "No textual changes between these revisions."
            : "This is the first revision — nothing to compare against."}
        </p>
      ) : (
        diffs.map((field) => (
          <section key={field.field}>
            <h4 className="mb-1.5 font-bold text-[11px] uppercase tracking-wide text-[var(--tm-navy)]">
              {field.label}
            </h4>
            <p className="whitespace-pre-wrap rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-2.5 text-[13px] leading-relaxed text-[var(--tm-text)]">
              {field.segments.map((seg, i) => (
                <DiffRun key={i} segment={seg} />
              ))}
            </p>
          </section>
        ))
      )}
    </div>
  );
}

function DiffRun({ segment }: { readonly segment: DiffSegment }) {
  if (segment.type === "equal") return <span>{segment.value}</span>;
  if (segment.type === "insert") {
    return (
      <span className="rounded-[2px] bg-[var(--tm-value-up)]/15 text-[var(--tm-value-up)]">
        {segment.value}
      </span>
    );
  }
  return (
    <span className="rounded-[2px] bg-[var(--tm-red)]/12 text-[var(--tm-red)] line-through">
      {segment.value}
    </span>
  );
}
