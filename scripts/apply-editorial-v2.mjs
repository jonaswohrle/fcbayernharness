// One-off migration runner for the editorial v2 schema bump
// (20260614000002_editorial_v2.sql): adds article revision tracking and the
// rumor `drafted_at` marker. Applies the SQL, then prints the new columns/tables
// as a sanity check. Kept as a standalone script because it predates a formal
// migration runner; safe to re-run since the migration is idempotent.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import postgres from "postgres";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Minimal .env.local loader (KEY="value" / KEY=value).
function loadEnv() {
  try {
    const raw = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let val = m[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(m[1] in process.env)) process.env[m[1]] = val;
    }
  } catch {
    /* ignore */
  }
}

loadEnv();

const url =
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL;
if (!url) {
  console.error("No database URL found in env.");
  process.exit(1);
}

const file = join(
  __dirname,
  "..",
  "supabase",
  "migrations",
  "20260614000002_editorial_v2.sql",
);
const sqlText = readFileSync(file, "utf8");

const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 5 });

try {
  await sql.unsafe(sqlText);
  console.log("Migration applied.");

  const cols = await sql.unsafe(
    `select table_name, column_name from information_schema.columns
     where table_schema='public'
       and ((table_name='article_drafts' and column_name in ('head_revision_id','rev_count'))
         or (table_name='transfer_rumors' and column_name='drafted_at'))
     order by table_name, column_name`,
  );
  console.log("New columns:", cols.map((c) => `${c.table_name}.${c.column_name}`).join(", "));

  const tables = await sql.unsafe(
    `select table_name from information_schema.tables
     where table_schema='public' and table_name in ('article_revisions','editorial_feedback')
     order by table_name`,
  );
  console.log("New tables:", tables.map((t) => t.table_name).join(", "));
} catch (err) {
  console.error("Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
