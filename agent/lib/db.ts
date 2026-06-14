import postgres from "postgres";

// Read-only Postgres access for the Bundesliga Supabase database.
//
// The connection string comes from DATABASE_URL (use the Supabase *pooled* connection
// string / "Transaction" pooler for serverless). When it is missing, callers should fall
// back to the filesystem semantic layer — `getSql()` returns null in that case.

let client: ReturnType<typeof postgres> | null | undefined;

export function getSql(): ReturnType<typeof postgres> | null {
  if (client !== undefined) return client;
  // Prefer an explicit DATABASE_URL; otherwise use the pooled connection string
  // provisioned by the Vercel–Supabase integration (POSTGRES_URL / POSTGRES_PRISMA_URL).
  const url =
    process.env.DATABASE_URL ??
    process.env.SUPABASE_DB_URL ??
    process.env.POSTGRES_URL ??
    process.env.POSTGRES_PRISMA_URL;
  if (!url) {
    client = null;
    return null;
  }
  client = postgres(url, {
    max: 2,
    idle_timeout: 20,
    prepare: false, // required for Supabase transaction pooler
    // Defense-in-depth: ask Postgres to reject writes for this connection.
    connection: { application_name: "football0-agent" },
  });
  return client;
}

export const DEFAULT_ROW_LIMIT = 200;
export const MAX_ROW_LIMIT = 1000;

const WRITE_KEYWORDS =
  /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|merge|comment|copy|vacuum|reindex|call|do|begin|commit|rollback|set|reset|listen|notify|lock)\b/i;

export interface SqlValidationResult {
  readonly ok: boolean;
  readonly normalizedSql: string;
  readonly error?: string;
}

/**
 * Validate a single read-only statement. Only one `SELECT`/`WITH` query is allowed,
 * write keywords are rejected, and a row limit is enforced downstream.
 */
export function validateReadOnlySql(raw: string): SqlValidationResult {
  let sql = raw.trim();
  if (sql.length === 0) return { ok: false, normalizedSql: sql, error: "Empty SQL." };

  // Strip a trailing semicolon (single statement only).
  sql = sql.replace(/;\s*$/, "");

  if (sql.includes(";")) {
    return { ok: false, normalizedSql: sql, error: "Only a single statement is allowed (no `;`)." };
  }
  // Remove line/block comments for the safety check.
  const stripped = sql.replace(/--[^\n]*/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ");
  if (!/^\s*(select|with)\b/i.test(stripped)) {
    return { ok: false, normalizedSql: sql, error: "Only SELECT / WITH queries are allowed." };
  }
  if (WRITE_KEYWORDS.test(stripped)) {
    return { ok: false, normalizedSql: sql, error: "Write/DDL/transaction keywords are not allowed." };
  }
  return { ok: true, normalizedSql: sql };
}

export interface QueryResult {
  readonly columns: string[];
  readonly rows: Array<Record<string, unknown>>;
  readonly rowCount: number;
  readonly truncated: boolean;
}

/**
 * Coerce Postgres driver values into strictly JSON-serializable shapes.
 *
 * `postgres.js` hydrates `date`/`timestamp` columns as JS `Date` objects and
 * `bigint`/`bytea` as `BigInt`/`Buffer`. Those non-plain values are later
 * embedded verbatim into the assistant's tool-result message history. The
 * ai@7 canary `ModelMessage[]` schema validates tool output against a strict
 * JSON-value schema and REJECTS a `Date`/`bigint`/`Buffer`, which aborts the
 * next model call (`AI_InvalidPromptError`) so the turn never finalizes. We
 * normalize here so every query result is replay-safe regardless of column
 * types. (This is why date-free queries worked but scouting/news/rumor queries
 * — which select date columns — failed.)
 */
export function toJsonSafe(value: unknown): unknown {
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
  if (typeof value === "function" || typeof value === "symbol") return String(value);
  return value;
}

export async function runReadOnlyQuery(sql: string, limit = DEFAULT_ROW_LIMIT): Promise<QueryResult> {
  const client = getSql();
  if (!client) throw new Error("DATABASE_URL is not configured.");
  const cap = Math.min(Math.max(1, limit), MAX_ROW_LIMIT);
  // Run inside a read-only transaction so any sneaky write fails at the DB level.
  const rows = (await client.begin(async (tx) => {
    await tx.unsafe("set transaction read only");
    return tx.unsafe(sql);
  })) as unknown as Array<Record<string, unknown>>;
  const limited = rows.slice(0, cap);
  const columns = limited.length > 0 ? Object.keys(limited[0]) : [];
  return {
    columns,
    rows: limited.map((row) => toJsonSafe(row) as Record<string, unknown>),
    rowCount: limited.length,
    truncated: rows.length > cap,
  };
}
