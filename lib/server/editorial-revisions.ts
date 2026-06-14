import "server-only";
import { getStoreSql } from "./artifact-store";

/**
 * Next-runtime twin of the editorial revision/feedback helpers in
 * `agent/lib/db-write.ts`. The agent tools live inside the Eve compilation
 * boundary and can't be imported from Next code, so the workflow and the API
 * routes read/write the same `article_revisions` + `editorial_feedback` tables
 * through this mirror. Identical SQL shape ⇒ both sides see the same ledger.
 */

function toJsonSafe(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value instanceof Uint8Array) return Buffer.from(value).toString("base64");
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = toJsonSafe(val);
    }
    return out;
  }
  return value;
}

export interface RevisionInput {
  readonly draftId: string;
  readonly payload: Record<string, unknown>;
  readonly author: "agent" | "editor" | "system";
  readonly changeSummary?: string | null;
  readonly feedbackId?: string | null;
  readonly basedOnRevisionId?: string | null;
}

/** Insert a revision (atomic rev_number) and advance the draft head. */
export async function insertRevision(
  input: RevisionInput,
): Promise<Record<string, unknown>> {
  const sql = getStoreSql();
  if (!sql) throw new Error("DATABASE_URL is not configured for writes.");

  const title =
    typeof input.payload.headline === "string"
      ? input.payload.headline
      : String((input.payload as { title?: unknown }).title ?? "Untitled");

  const revision = await sql.begin(async (tx) => {
    const [{ next_rev }] = (await tx.unsafe(
      `select coalesce(max(rev_number), 0) + 1 as next_rev
         from public.article_revisions where draft_id = $1`,
      [input.draftId],
    )) as Array<{ next_rev: number }>;

    const [rev] = (await tx.unsafe(
      `insert into public.article_revisions
         (draft_id, rev_number, payload, author, change_summary, feedback_id, based_on_revision_id)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning *`,
      [
        input.draftId,
        next_rev,
        tx.json(input.payload as Parameters<typeof tx.json>[0]) as never,
        input.author,
        input.changeSummary ?? null,
        input.feedbackId ?? null,
        input.basedOnRevisionId ?? null,
      ] as never[],
    )) as Array<Record<string, unknown>>;

    await tx.unsafe(
      `update public.article_drafts
         set head_revision_id = $2, rev_count = $3, payload = $4, title = $5, updated_at = now()
       where id = $1`,
      [
        input.draftId,
        rev.id,
        next_rev,
        tx.json(input.payload as Parameters<typeof tx.json>[0]) as never,
        title,
      ] as never[],
    );

    return rev;
  });

  return toJsonSafe(revision) as Record<string, unknown>;
}

export async function getHeadRevision(
  draftId: string,
): Promise<Record<string, unknown> | null> {
  const sql = getStoreSql();
  if (!sql) return null;
  const [row] = await sql.unsafe(
    `select * from public.article_revisions
       where draft_id = $1 order by rev_number desc limit 1`,
    [draftId],
  );
  return row ? (toJsonSafe(row) as Record<string, unknown>) : null;
}

export async function listRevisions(
  draftId: string,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select * from public.article_revisions
       where draft_id = $1 order by rev_number asc`,
    [draftId],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

export async function revisionExistsForFeedback(feedbackId: string): Promise<boolean> {
  const sql = getStoreSql();
  if (!sql) return false;
  const rows = await sql.unsafe(
    `select 1 from public.article_revisions where feedback_id = $1 limit 1`,
    [feedbackId],
  );
  return rows.length > 0;
}

export interface FeedbackInput {
  readonly draftId: string;
  readonly role: "editor" | "agent" | "system";
  readonly kind: "change_request" | "agent_reply" | "note" | "decision";
  readonly body: string;
  readonly resultingRevisionId?: string | null;
}

export async function insertFeedback(
  input: FeedbackInput,
): Promise<Record<string, unknown>> {
  const sql = getStoreSql();
  if (!sql) throw new Error("DATABASE_URL is not configured for writes.");
  const [row] = (await sql.unsafe(
    `insert into public.editorial_feedback (draft_id, role, kind, body, resulting_revision_id)
     values ($1, $2, $3, $4, $5) returning *`,
    [
      input.draftId,
      input.role,
      input.kind,
      input.body,
      input.resultingRevisionId ?? null,
    ] as never[],
  )) as Array<Record<string, unknown>>;
  return toJsonSafe(row) as Record<string, unknown>;
}

export async function listFeedback(
  draftId: string,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select * from public.editorial_feedback
       where draft_id = $1 order by created_at asc`,
    [draftId],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

/**
 * All editorial drafts joined with their latest workflow status + rev count.
 * Powers the desk's review queue (grouped by status) and published feed.
 */
export async function listEditorialDrafts(
  owner = "demo",
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select d.id, d.title, d.payload, d.status as draft_status, d.rev_count,
            d.source_rumor_id, d.assignee, d.published_at, d.head_revision_id,
            d.created_at, d.updated_at,
            w.id as workflow_id, w.status as workflow_status
       from public.article_drafts d
       left join lateral (
         select id, status from public.editorial_workflows w
         where w.draft_id = d.id order by updated_at desc limit 1
       ) w on true
      where d.anon_owner = $1
      order by d.updated_at desc
      limit 200`,
    [owner],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

/** The editorial workflow row for a draft (latest), or null. */
export async function getWorkflowByDraft(
  draftId: string,
): Promise<Record<string, unknown> | null> {
  const sql = getStoreSql();
  if (!sql) return null;
  const [row] = await sql.unsafe(
    `select * from public.editorial_workflows
       where draft_id = $1 order by updated_at desc limit 1`,
    [draftId],
  );
  return row ? (toJsonSafe(row) as Record<string, unknown>) : null;
}
