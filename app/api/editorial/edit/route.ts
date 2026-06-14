import { NextResponse } from "next/server";
import { ArticlePayloadSchema, coercePayload } from "@/lib/artifacts";
import { getRowById, getStoreSql } from "@/lib/server/artifact-store";
import { getHeadRevision, insertRevision } from "@/lib/server/editorial-revisions";

export const runtime = "nodejs";

/**
 * Human inline edit from the desk's Edit tab. Writes a new revision authored by
 * the editor (based on the current head) WITHOUT touching the workflow — the
 * editor is directly amending the draft, not requesting an agent change. The
 * agentic loop is reserved for the feedback composer (which resumes the run).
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

  const patch = (record.patch ?? {}) as Record<string, unknown>;
  const changeSummary =
    typeof record.changeSummary === "string" && record.changeSummary.trim().length > 0
      ? record.changeSummary.trim()
      : "Editor inline edit";

  try {
    const draft = await getRowById("article_drafts", draftId);
    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
    }

    const head = await getHeadRevision(draftId);
    const currentRaw = head?.payload ?? draft.payload;
    const current = ArticlePayloadSchema.safeParse(coercePayload(currentRaw));
    if (!current.success) {
      return NextResponse.json(
        { ok: false, error: "Current draft payload is invalid." },
        { status: 422 },
      );
    }

    const nextParsed = ArticlePayloadSchema.safeParse({ ...current.data, ...patch });
    if (!nextParsed.success) {
      return NextResponse.json(
        { ok: false, error: "Edited payload is invalid.", issues: nextParsed.error.issues },
        { status: 422 },
      );
    }

    const rev = await insertRevision({
      draftId,
      payload: nextParsed.data as unknown as Record<string, unknown>,
      author: "editor",
      changeSummary,
      basedOnRevisionId: head ? String(head.id) : null,
    });

    return NextResponse.json({
      ok: true,
      draftId,
      revisionId: String(rev.id),
      revNumber: Number(rev.rev_number ?? 0),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
