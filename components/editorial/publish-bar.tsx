"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { EditorialPhase } from "@/lib/editorial";
import { Button } from "@/components/ui/button";

/**
 * Approve & publish. Enabled only when the draft is awaiting review (the run is
 * suspended). Resumes the durable workflow with an `approve` decision so the
 * publish step runs durably.
 */
export function PublishBar({
  draftId,
  phase,
  onPublished,
}: {
  readonly draftId: string;
  readonly phase: EditorialPhase;
  readonly onPublished: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const published = phase === "published";
  const canPublish = phase === "awaiting_review";

  async function approve() {
    if (!canPublish) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/editorial/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, decision: "approve", reviewer: "Editor" }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error ?? "Could not publish.");
        return;
      }
      onPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (published) {
    return (
      <div className="flex items-center gap-2 rounded-sm border border-[var(--tm-value-up)]/35 bg-[var(--tm-value-up)]/12 px-3 py-2.5 font-semibold text-[13px] text-[var(--tm-value-up)]">
        <CheckCircle2 className="size-4" /> Published
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        onClick={approve}
        disabled={!canPublish || busy}
        className="w-full bg-[var(--tm-value-up)] py-2.5 text-[13px] hover:bg-[var(--tm-value-up)]/90"
        title={canPublish ? undefined : "Available once the draft is awaiting review."}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
        Approve &amp; publish
      </Button>
      {error ? (
        <p className="text-[12px] text-[var(--tm-red)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
