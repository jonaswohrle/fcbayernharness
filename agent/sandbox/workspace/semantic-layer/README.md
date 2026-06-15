# Bundesliga Semantic Layer (2025/26)

**This directory contains definitions only — no row data.** All football rows live in Supabase Postgres.
The agent grounds here first, then queries the database with `query_database`.

## Source hierarchy (read in this order)

1. `catalog.yml` — discover entities and sample questions
2. `metrics.yml` — canonical metric definitions and SQL hints
3. `glossary.yml` — terminology (market value, marquee, U21, …)
4. `entities/*.yml` — full schema, joins, profiled sample values
5. `guides/*.md` — domain playbooks
6. `SCHEMA.md` — quick SQL reference
7. **`query_database`** — read-only SQL against Supabase (the only data path for rows)

## Layout

| Path | Purpose |
| --- | --- |
| `catalog.yml` | Entity inventory |
| `metrics.yml` | KPI definitions |
| `glossary.yml` | Terms |
| `entities/` | Per-table schema + profiles |
| `guides/` | Domain guides |
| `SCHEMA.md` | SQL quick reference |

## How to explore (sandbox)

```bash
cat /workspace/semantic-layer/catalog.yml
grep -i "marquee" /workspace/semantic-layer/glossary.yml
cat /workspace/semantic-layer/entities/players.yml
```

Then run SQL via `query_database`. Never invent numbers — if the DB is unavailable, say so.

> Dataset: 18 clubs, 502 players, transfer rumors, completed transfers, and news items in Supabase. Prefer Transfermarkt-imported rows via `data_source = 'transfermarkt'` when available. Run `pnpm semantic:build` against the DB to refresh exact row counts.
