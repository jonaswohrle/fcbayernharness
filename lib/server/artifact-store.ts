import "server-only";
import postgres from "postgres";

/**
 * Next-runtime mirror of `agent/lib/db-write.ts`.
 *
 * The agent tools (`agent/tools/*`) persist artifacts through
 * `agent/lib/db-write.ts`. That module lives inside the Eve agent compilation
 * boundary (the `agent/` tree is excluded from the Next tsconfig and uses
 * explicit `.ts` import specifiers), so it cannot be imported from Next code
 * without leaking that boundary. This module is the API/workflow-side twin:
 * identical tables, columns, and SQL shape, so reads here see exactly what the
 * agent tools wrote and vice versa.
 */

let writeClient: ReturnType<typeof postgres> | null | undefined;

export function getStoreSql(): ReturnType<typeof postgres> | null {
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
    connection: { application_name: "football0-next" },
  });
  return writeClient;
}

export const DEFAULT_OWNER = "demo";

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

/**
 * Wrap plain objects/arrays as `sql.json(...)` so postgres.js stores them as a
 * real `jsonb` value. Passing a pre-stringified JSON string instead makes
 * postgres.js double-encode it (the column ends up holding a JSON *string*),
 * which then fails every reader's schema parse. Primitives pass through.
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
  const sql = getStoreSql();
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
  const sql = getStoreSql();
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
  const sql = getStoreSql();
  if (!sql) throw new Error("DATABASE_URL is not configured.");
  const [row] = await sql.unsafe(`select * from public.${table} where id = $1`, [id]);
  return row ? (toJsonSafe(row) as Record<string, unknown>) : null;
}

export async function listArtifacts(
  owner = DEFAULT_OWNER,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `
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
  `,
    [owner],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

export async function listDraftsByStatus(
  status: string,
  owner = DEFAULT_OWNER,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select id, title, payload, status, source_rumor_id, assignee, review_notes,
            published_at, created_at, updated_at
     from public.article_drafts
     where anon_owner = $1 and status = $2
     order by updated_at desc
     limit 100`,
    [owner, status],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

/**
 * The editorial review queue: drafts that still need an editor's eyes. Includes
 * both `in_review` and `changes_requested` so a draft a chat agent sent back for
 * changes stays visible in /internal rather than vanishing from the queue.
 */
export async function listReviewQueue(
  owner = DEFAULT_OWNER,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select id, title, payload, status, source_rumor_id, assignee, review_notes,
            published_at, created_at, updated_at
     from public.article_drafts
     where anon_owner = $1 and status in ('in_review', 'changes_requested')
     order by updated_at desc
     limit 100`,
    [owner],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

export async function listPublished(
  owner = DEFAULT_OWNER,
): Promise<Array<Record<string, unknown>>> {
  const sql = getStoreSql();
  if (!sql) return [];
  const rows = await sql.unsafe(
    `select id, title, payload, status, published_at, created_at, updated_at
     from public.article_drafts
     where anon_owner = $1 and status = 'published'
     order by published_at desc nulls last, updated_at desc
     limit 50`,
    [owner],
  );
  return rows.map((r) => toJsonSafe(r) as Record<string, unknown>);
}

export async function getArtifactById(
  id: string,
): Promise<Record<string, unknown> | null> {
  const sql = getStoreSql();
  if (!sql) return null;
  for (const table of ["reports", "article_drafts", "watchlists", "digests"]) {
    const [row] = await sql.unsafe(
      `select *, '${table}' as __table from public.${table} where id = $1`,
      [id],
    );
    if (row) return toJsonSafe(row) as Record<string, unknown>;
  }
  return null;
}
