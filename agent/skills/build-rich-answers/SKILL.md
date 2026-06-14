---
description: Build rich answers with charts, tables, cards, and finalize_answer payloads. Use for rankings, comparisons, scouting, dashboards, and any analytical answer that benefits from visualization.
---

# Build rich answers

Use when the user asks for rankings, comparisons, scouting reports, or any analytical answer that
benefits from charts, tables, or cards.

## Workflow

1. Ground in semantic layer (catalog → metrics → entities → guides).
2. Run `query_database` with read-only SQL.
3. Optionally call `create_chart` for each visualization (max 4).
4. Call `finalize_answer` with the full payload.

## When to chart

| Question type | Chart type |
| --- | --- |
| Squad value ranking | horizontal bar |
| Top scorers / contributions | column bar |
| Age distribution | histogram/bar |
| Player comparison (2-4 players) | radar |
| Market value over time (if aggregated) | line/area |
| Rumor probability board | bar with color |

## When to use cards

- **player** cards for scouting highlights (name, club, value, position, stats)
- **club** cards for club summaries
- **rumor** cards for transfer stories
- **metric** cards for headline KPIs (e.g. "€400m total league value")

## finalize_answer fields

- `answer`: 1-6 sentences, lead with the answer
- `confidence`: high | medium | low
- `keyObservations`: 2-5 supporting bullets for analytical answers
- `sql`: the main query (not inline in answer text)
- `charts`: validated specs from `create_chart`
- `table`: compact preview for rankings (≤50 rows, ≤12 columns)
- `cards`: signature UI cards
- **Demo mode only**: `semanticRefs`, `infra`

## Demo mode infra template

Always include when mode=demo:
```json
[
  { "component": "AI Gateway", "detail": "anthropic/claude-opus-4.8", "icon": "gateway" },
  { "component": "Eve Runtime", "detail": "durable agent session + tool orchestration", "icon": "eve" },
  { "component": "Vercel Sandbox", "detail": "bash/grep over semantic-layer YAML", "icon": "sandbox" },
  { "component": "Supabase Postgres", "detail": "read-only SQL via query_database", "icon": "supabase" }
]
```

Only add components you actually used. If you didn't read sandbox files, omit Sandbox.
