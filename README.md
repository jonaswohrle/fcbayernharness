# Football0 ⚽️

A **Bundesliga 2025/26 research agent** built on Vercel's [**Eve**](https://beta.eve.dev) framework —
the production-grade demo for the Transfermarkt workshop.

Ask it anything about Bundesliga clubs, squads, market values, transfers, rumors, and news. It answers
like a polished football-data product in **Customer mode**, and shows how it got the answer (semantic
layer + SQL + Vercel infra) in **Demo mode**.

```
"Who are the 10 most valuable U21 players in the Bundesliga?"
"Give me a full scouting report on Jamal Musiala."
"Compare Bayern and Dortmund by squad value and top players."
"Build a dashboard showing squad market value ranking with a chart."
```

## What's inside

| Layer | What it is |
| --- | --- |
| **Eve agent** (`agent/`) | Filesystem-first agent with `query_database`, `create_chart`, and `finalize_answer` tools. |
| **Semantic model** (`agent/sandbox/workspace/semantic-layer/`) | Definitions only — catalog, metrics, glossary, entities, guides. No row data in the repo. |
| **Supabase Postgres** (`supabase/migrations/`) | Single source of truth for all football rows. |
| **AI Elements chat UI** | Multi-chat sidebar, streamed reasoning, rich charts/tables/cards, demo insight panel. |
| **WhatsApp channel** (`agent/channels/twilio.ts`) | Same agent over WhatsApp (Twilio). |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Data architecture

**The repo holds semantic definitions only.** All player/club/rumor/news rows live in Supabase.

```bash
# Load schema + data into Supabase (idempotent)
pnpm db:ingest

# Deliberately scrape cached Transfermarkt-derived data (does not touch DB)
pnpm tm:scrape -- --max-clubs 1 --out data/transfermarkt/smoke.json

# Import a Transfermarkt snapshot into Supabase
pnpm tm:import -- --file data/transfermarkt/bundesliga-2025.json

# Profile DB and regenerate semantic model files
pnpm semantic:build
```

Curated demo dataset: real club identities, realistic marquee players, synthesized squad depth. For real
Transfermarkt-derived Bundesliga rows, use the deliberate cached scraper/importer documented in
[`docs/TRANSFERMARKT_DATA.md`](docs/TRANSFERMARKT_DATA.md).

## Run locally

Requires **Node 24+** and **pnpm**.

```bash
pnpm install
pnpm db:ingest          # requires DATABASE_URL
pnpm semantic:build     # regenerates semantic-layer YAML from DB
pnpm dev                # http://localhost:3000
```

```bash
pnpm eve:info
pnpm eve:build
pnpm build
pnpm typecheck
```

Set `DATABASE_URL` (Supabase pooler) and `AI_GATEWAY_API_KEY` — see `.env.example`.

## Deploy

Live at **https://football0.vercel.app**

```bash
vercel deploy --prod
```

## For the workshop

[`docs/DEMO.md`](docs/DEMO.md) — run-of-show, prompts, and demo-mode talking points.
