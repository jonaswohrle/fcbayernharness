import { NextResponse } from "next/server";
import { ArticlePayloadSchema, coercePayload } from "@/lib/artifacts";
import { editorialPhase } from "@/lib/editorial";
import { getRowById, getStoreSql } from "@/lib/server/artifact-store";
import {
  getWorkflowByDraft,
  listFeedback,
  listRevisions,
} from "@/lib/server/editorial-revisions";

export const runtime = "nodejs";

/**
 * Single-draft detail for the desk's center + right panes, in one fetch: the
 * current head payload, the full revision ledger (with parsed payloads for the
 * Diff/History tabs), the feedback thread, and the canonical phase. Polled
 * (~1.5s) so the desk reflects the agent's progress live.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!getStoreSql()) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not configured." },
      { status: 503 },
    );
  }

  const { id } = await params;

  try {
    const draft = await getRowById("article_drafts", id);
    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
    }

    const [revisions, feedback, workflow] = await Promise.all([
      listRevisions(id),
      listFeedback(id),
      getWorkflowByDraft(id),
    ]);

    const headPayload = ArticlePayloadSchema.safeParse(coercePayload(draft.payload));
    const workflowStatus = workflow?.status ? String(workflow.status) : null;
    const draftStatus = String(draft.status ?? "");

    return NextResponse.json({
      ok: true,
      draft: {
        id: String(draft.id),
        title: String(draft.title ?? ""),
        phase: editorialPhase(workflowStatus, draftStatus),
        draftStatus,
        workflowStatus,
        workflowId: workflow ? String(workflow.id) : null,
        revCount: Number(draft.rev_count ?? 0),
        headRevisionId: draft.head_revision_id ? String(draft.head_revision_id) : null,
        sourceRumorId: draft.source_rumor_id ? String(draft.source_rumor_id) : null,
        assignee: draft.assignee ? String(draft.assignee) : null,
        publishedAt: draft.published_at ? String(draft.published_at) : null,
        updatedAt: draft.updated_at ? String(draft.updated_at) : null,
        payload: headPayload.success ? headPayload.data : draft.payload,
      },
      revisions: revisions.map((r) => {
        const parsed = ArticlePayloadSchema.safeParse(coercePayload(r.payload));
        return {
          id: String(r.id),
          revNumber: Number(r.rev_number ?? 0),
          author: String(r.author ?? "system"),
          changeSummary: r.change_summary ? String(r.change_summary) : null,
          feedbackId: r.feedback_id ? String(r.feedback_id) : null,
          basedOnRevisionId: r.based_on_revision_id ? String(r.based_on_revision_id) : null,
          createdAt: r.created_at ? String(r.created_at) : null,
          payload: parsed.success ? parsed.data : r.payload,
        };
      }),
      feedback: feedback.map((f) => ({
        id: String(f.id),
        role: String(f.role ?? "system"),
        kind: String(f.kind ?? "note"),
        body: String(f.body ?? ""),
        resultingRevisionId: f.resulting_revision_id ? String(f.resulting_revision_id) : null,
        createdAt: f.created_at ? String(f.created_at) : null,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
