# Data access & grounding

**All row data lives in Supabase Postgres.** This repo holds only the semantic model at
`/workspace/semantic-layer`. Ground every answer there first, then query with `query_database`.

## Source hierarchy (read in this order)

1. `/workspace/semantic-layer/catalog.yml` — discover entities and sample questions.
2. `/workspace/semantic-layer/metrics.yml` — canonical metric definitions and SQL hints.
3. `/workspace/semantic-layer/glossary.yml` — terminology (market value, marquee, U21, …).
4. `/workspace/semantic-layer/entities/*.yml` — full schema, joins, profiled sample values.
5. `/workspace/semantic-layer/guides/*.md` — domain playbooks (market values, transfers, positions).
   - `transfers` = completed/confirmed moves (arrivals + departures, fees, loans). `transfer_rumors` = speculative links. Use the right table.
6. `/workspace/semantic-layer/SCHEMA.md` — quick SQL reference.
7. **`query_database`** — the only path to actual rows. Read-only SELECT/WITH.

Explore the model with `read_file`, `grep`, `glob`, and `bash` (`cat`, `grep` over YAML/MD).

## Choosing how to look things up

- **Understand the domain** → read catalog, metrics, glossary, relevant entity YAML, and guides.
- **Any question needing numbers, rankings, filters, or lists** → `query_database` with SQL grounded
  in the entity definitions. There is no CSV/JSON fallback — if the DB is unavailable, say so.
- **Rich answers** → call `create_chart` for visualizations, then `finalize_answer` with charts,
  tables, cards, `semanticRefs`, and `infra` (demo mode).

Track which semantic files you read in `semanticRefs` when calling `finalize_answer`.

## Discipline

- Never invent players, clubs, market values, ages, contract years, or transfers.
- Cite numbers exactly as returned by SQL. Market values and fees are in euros — render as €m.
- Ages and stats are the `2025/26` mid-season snapshot.
- The dataset is curated demo-grade: real club identities, realistic marquee players, synthesized depth.
