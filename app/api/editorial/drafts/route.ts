import { NextResponse } from "next/server";
import { ArticlePayloadSchema, coercePayload } from "@/lib/artifacts";
import { editorialPhase, type EditorialPhase } from "@/lib/editorial";
import { getStoreSql } from "@/lib/server/artifact-store";
import { listEditorialDrafts } from "@/lib/server/editorial-revisions";

export const runtime = "nodejs";

/**
 * Editorial dashboard data. Every draft joined with its latest workflow status
 * + revision count, bucketed by canonical phase so the desk's review queue can
 * render each group with the right chip — plus a flat published feed.
 */

export interface DraftView {
  id: string;
  title: string;
  phase: EditorialPhase;
  draftStatus: string;
  workflowStatus: string | null;
  workflowId: string | null;
  revCount: number;
  sourceRumorId: string | null;
  assignee: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
  payload: unknown;
}

function toDraftView(row: Record<string, unknown>): DraftView {
  const parsed = ArticlePayloadSchema.safeParse(coercePayload(row.payload));
  const workflowStatus = row.workflow_status ? String(row.workflow_status) : null;
  const draftStatus = String(row.draft_status ?? "");
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    phase: editorialPhase(workflowStatus, draftStatus),
    draftStatus,
    workflowStatus,
    workflowId: row.workflow_id ? String(row.workflow_id) : null,
    revCount: Number(row.rev_count ?? 0),
    sourceRumorId: row.source_rumor_id ? String(row.source_rumor_id) : null,
    assignee: row.assignee ? String(row.assignee) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
    payload: parsed.success ? parsed.data : row.payload,
  };
}

export async function GET() {
  if (!getStoreSql()) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not configured." },
      { status: 503 },
    );
  }
  try {
    const rows = await listEditorialDrafts();
    const all = rows.map(toDraftView);
    const published = all.filter((d) => d.phase === "published");
    const queue = all.filter((d) => d.phase !== "published");
    return NextResponse.json({ ok: true, queue, published });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
