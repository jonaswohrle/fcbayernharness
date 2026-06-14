import { NextResponse } from "next/server";
import { resumeHook } from "workflow/api";
import { editorialHookToken, ReviewDecisionSchema } from "@/lib/editorial";
import { getStoreSql } from "@/lib/server/artifact-store";
import { insertFeedback } from "@/lib/server/editorial-revisions";

export const runtime = "nodejs";

/**
 * Resume a suspended editorial-review workflow with a human decision.
 *
 * Body: { draftId, decision: "approve" | "changes_requested", feedback?, reviewer? }
 *
 * On "changes_requested" we first persist the editor's natural-language request
 * as an `editorial_feedback` row, then resume the run with both the feedback
 * text and its `feedbackId` (the idempotency anchor the revising step keys on).
 * The deterministic hook token (`editorial:<draftId>`) routes the decision to
 * the exact run awaiting it. Returns 409 when no run is suspended for the draft.
 */
export async function POST(request: Request) {
  if (!getStoreSql()) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const record = (body ?? {}) as Record<string, unknown>;
  const draftId = typeof record.draftId === "string" ? record.draftId : null;
  if (!draftId) {
    return NextResponse.json({ ok: false, error: "draftId is required." }, { status: 400 });
  }

  const reviewer = typeof record.reviewer === "string" ? record.reviewer : "Editor";
  const decision = record.decision;

  let feedbackId: string | undefined;
  let decisionPayload: unknown;

  if (decision === "changes_requested") {
    const feedback =
      typeof record.feedback === "string" ? record.feedback.trim() : "";
    if (feedback.length === 0) {
      return NextResponse.json(
        { ok: false, error: "feedback is required to request changes." },
        { status: 400 },
      );
    }
    try {
      const fb = await insertFeedback({
        draftId,
        role: "editor",
        kind: "change_request",
        body: feedback,
      });
      feedbackId = String(fb.id);
    } catch (error) {
      return NextResponse.json(
        { ok: false, error: error instanceof Error ? error.message : String(error) },
        { status: 500 },
      );
    }
    decisionPayload = { decision, reviewer, feedback, feedbackId };
  } else {
    decisionPayload = { decision, reviewer };
  }

  const parsed = ReviewDecisionSchema.safeParse(decisionPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid decision.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const hook = await resumeHook(editorialHookToken(draftId), parsed.data);
    return NextResponse.json({
      ok: true,
      draftId,
      runId: hook.runId,
      decision: parsed.data.decision,
      ...(feedbackId ? { feedbackId } : {}),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "No editorial run is awaiting review for this draft.",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 409 },
    );
  }
}
