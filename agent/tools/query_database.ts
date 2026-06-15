/**
 * The agent's read-only window into the Bundesliga database. Safety is layered
 * deliberately: this tool refuses to run without a configured DB, then
 * `validateReadOnlySql` rejects anything that isn't a single SELECT/WITH, and
 * `runReadOnlyQuery` still executes inside a `read only` transaction — so even a
 * validator miss can't mutate data. Results come back JSON-safe for replay.
 */
import { defineTool } from "eve/tools";
import { z } from "zod";
import {
  DEFAULT_ROW_LIMIT,
  MAX_ROW_LIMIT,
  getSql,
  runReadOnlyQuery,
  validateReadOnlySql,
} from "../lib/db.ts";

export default defineTool({
  description: `Run a single read-only SQL query against the Bundesliga Postgres database (Supabase).

Use this for anything that needs filtering, sorting, ranking, grouping, or aggregation across the
dataset — e.g. "most valuable U21 players", "top scorers per club", "clubs by squad value",
"players whose contracts expire in 2026". For a single player's profile or one club's squad, reading
the semantic-layer files (read_file / grep over /workspace/semantic-layer) is usually faster.

Tables: clubs, players, transfer_rumors, news (+ view club_value_ranking). Transfermarkt imports add
data_source, source_url, transfermarkt_url, scraped_at, and raw_transfermarkt provenance fields. Read
/workspace/semantic-layer/entities/*.yml and SCHEMA.md for columns before writing SQL.

Rules:
- Exactly ONE statement, starting with SELECT or WITH. No writes/DDL/semicolons.
- Use explicit columns; avoid SELECT * for wide results.
- Default ${DEFAULT_ROW_LIMIT}-row cap (max ${MAX_ROW_LIMIT}). Add your own LIMIT for "top N" questions.
- market_value_eur and fee_estimate_eur are in euros; divide by 1e6 for millions.
- When the user asks for real Transfermarkt-derived data, prefer data_source = 'transfermarkt' rows.

All row data lives in Supabase — there is no filesystem data fallback. If the database is not
configured, tell the user the database is unavailable.`,
  inputSchema: z.object({
    sql: z.string().min(1).describe("A single read-only SELECT or WITH query."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_ROW_LIMIT)
      .optional()
      .describe(`Row cap for inline results (default ${DEFAULT_ROW_LIMIT}).`),
  }),
  async execute({ sql, limit }) {
    if (!getSql()) {
      return {
        ok: false,
        databaseConfigured: false,
        notice:
          "DATABASE_URL is not set — Supabase is the only data source. Cannot answer with row data until the database is connected.",
      };
    }

    const validation = validateReadOnlySql(sql);
    if (!validation.ok) {
      return { ok: false, error: validation.error, attemptedSql: sql };
    }

    try {
      const result = await runReadOnlyQuery(validation.normalizedSql, limit ?? DEFAULT_ROW_LIMIT);
      return {
        ok: true,
        sql: validation.normalizedSql,
        columns: result.columns,
        rowCount: result.rowCount,
        truncated: result.truncated,
        rows: result.rows,
        note: result.truncated
          ? `Results capped at ${limit ?? DEFAULT_ROW_LIMIT} rows; add a tighter filter or LIMIT for the full set.`
          : undefined,
      };
    } catch (error) {
      return {
        ok: false,
        attemptedSql: validation.normalizedSql,
        error: error instanceof Error ? error.message : String(error),
        hint: "Re-check table/column names against /workspace/semantic-layer/SCHEMA.md, then revise the query.",
      };
    }
  },
});
