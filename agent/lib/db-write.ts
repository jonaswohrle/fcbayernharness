import postgres from "postgres";
import { toJsonSafe } from "./db.ts";

let writeClient: ReturnType<typeof postgres> | null | undefined;

export function getWriteSql(): ReturnType<typeof postgres> | null {
  if (writeClient !== undefined) return writeClient;
  const url =
    process.env.DATABASE_URL ??
    process.env.SUPABASE_DB_URL ??
    process.env.POSTGRES_URL ??
    process.env.POSTGRES_PRISMA_URL;
  if (!url) {
    writeClient = null;
    return null;
  }
  writeClient = postgres(url, {
    max: 2,
    idle_timeout: 20,
    prepare: false,
    connection: { application_name: "football0-write" },
  });
  return writeClient;
}

export const DEFAULT_OWNER = "demo";

/**
 * Wrap plain objects/arrays as `sql.json(...)` so postgres.js stores them as a
 * real `jsonb` value. Passing a pre-stringified JSON string instead makes
 * postgres.js double-encode it (the column holds a JSON *string*), which then
 * fails every reader's schema parse (e.g. /api/artifacts). Primitives pass
 * through unchanged.
 */
function toSqlValue(sql: ReturnType<typeof postgres>, value: unknown): unknown {
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    return sql.json(value as Parameters<typeof sql.json>[0]);
  }
  return value;
}

export async function insertRow<T extends Record<string, unknown>>(
  table: string,
  row: T,
): Promise<Record<string, unknown>> {
  const sql = getWriteSql();
  if (!sql) throw new Error("DATABASE_URL is not configured for writes.");
  const keys = Object.keys(row);
  const values = keys.map((k) => toSqlValue(sql, row[k]));
  const placeholders = keys.map((_, i) => `$${i + 1}`);
  const query = `insert into public.${table} (${keys.join(", ")}) values (${placeholders.join(", ")}) returning *`;
  const [inserted] = await sql.unsafe(query, values as never[]);
  return toJsonSafe(inserted) as Record<string, unknown>;
}

export async function updateRow(
  table: string,
  id: string,
  patch: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const sql = getWriteSql();
  if (!sql) throw new Error("DATABASE_URL is not configured for writes.");
  const keys = Object.keys(patch);
  if (keys.length === 0) throw new Error("Empty patch.");
  const sets = keys.map((k, i) => `${k} = $${i + 2}`);
  const values = [id, ...keys.map((k) => toSqlValue(sql, patch[k]))];
  const query = `update public.${table} set ${sets.join(", ")}, updated_at = now() where id = $1 returning *`;
  const [updated] = await sql.unsafe(query, values as never[]);
  if (!updated) throw new Error(`Row not found in ${table}: ${id}`);
  return toJsonSafe(updated) as Record<string, unknown>;
}

export async function getRowById(
  table: string,
  id: string,
): Promise<Record<string, unknown> | null> {
  const sql = getWriteSql();
  if (!sql) throw new Error("DATABASE_URL is not configured.");
  const [row] = await sql.unsafe(`select * from public.${table} where id = $1`, [id]);
  return row ? (toJsonSafe(row) as Record<string, unknown>) : null;
}

/**
 * Find the editorial-review workflow row still in flight for a draft (i.e. one
 * that is drafting / awaiting_review / changes_requested). Returns `null` when
 * the draft has no workflow (e.g. a chat-only draft created with
 * `create_article_draft`) or when its workflow already finished. Used by the
 * chat write-tools to decide whether to resume the durable workflow hook
 * instead of mutating the draft directly.
 */
export async function findActiveEditorialWorkflow(
  draftId: string,
): Promise<Record<string, unknown> | null> {
  const sql = getWriteSql();
  if (!sql) return null;
  const rows = await sql.unsafe(
    `select * from public.editorial_workflows
     where draft_id = $1 and status in ('drafting', 'awaiting_review', 'changes_requested')
     order by updated_at desc
     limit 1`,
    [draftId],
  );
  return rows[0] ? (toJsonSafe(rows[0]) as Record<string, unknown>) : null;
}

// ---------------------------------------------------------------------------
// Editorial v2 — revision ledger + feedback thread.
//
// Every agent / editor / system edit is one immutable `article_revisions` row
// carrying a full ArticlePayload snapshot and a change summary. `setHead`
// advances the draft's head pointer + denormalized payload/title so readers
// (the desk, the API) see the latest without joining. `editorial_feedback` is
// the agentic surface — change requests, agent replies, notes, decisions.
// ---------------------------------------------------------------------------

export interface RevisionInput {
  readonly draftId: string;
  readonly payload: Record<string, unknown>;
  readonly author: "agent" | "editor" | "system";
  readonly changeSummary?: string | null;
  readonly feedbackId?: string | null;
  readonly basedOnRevisionId?: string | null;
}

/**
 * Insert a revision (next rev_number computed atomically) and advance the
 * draft head to it. Returns the inserted revision row.
 */
export async function insertRevision(
  input: RevisionInput,
): Promise<Record<string, unknown>> {
  const sql = getWriteSql();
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

/** The current head revision of a draft (highest rev_number), or null. */
export async function getHeadRevision(
  draftId: string,
): Promise<Record<string, unknown> | null> {
  const sql = getWriteSql();
  if (!sql) return null;
  const [row] = await sql.unsafe(
    `select * from public.article_revisions
       where draft_id = $1 order by rev_number desc limit 1`,
    [draftId],
  );
  return row ? (toJsonSafe(row) as Record<string, unknown>) : null;
}

/** All revisions for a draft, oldest first. */
export async function listRevisions(
  draftId: string,
): Promise<Array<Record<string, unknown>>> {
  const sql = getWriteSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select * from public.article_revisions
       where draft_id = $1 order by rev_number asc`,
    [draftId],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

/** True when a revision already exists for the given feedback id (idempotency). */
export async function revisionExistsForFeedback(
  feedbackId: string,
): Promise<boolean> {
  const sql = getWriteSql();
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
  const sql = getWriteSql();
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

export async function listArtifacts(
  owner = DEFAULT_OWNER,
): Promise<Array<Record<string, unknown>>> {
  const sql = getWriteSql();
  if (!sql) return [];
  const rows = await sql.unsafe(`
    select id, 'report' as kind, title, payload, null as status, created_at, updated_at
    from public.reports where anon_owner = $1
    union all
    select id, 'article' as kind, title, payload, status, created_at, updated_at
    from public.article_drafts where anon_owner = $1
    union all
    select id, 'watchlist' as kind, title, payload, null as status, created_at, updated_at
    from public.watchlists where anon_owner = $1
    union all
    select id, 'digest' as kind, title, payload, null as status, created_at, updated_at
    from public.digests where anon_owner = $1
    order by updated_at desc
    limit 100
  `, [owner]);
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}
