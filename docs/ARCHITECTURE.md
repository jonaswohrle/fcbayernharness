# Architecture

Football0 is a deliberate, opinionated example of a **modern, minimal agent** on Vercel's **Eve**
framework. This document explains every design decision — it doubles as the script for the "how we
built it" portion of the workshop.

## 1. The thesis: less architecture, better agent

We follow Vercel's
[“We removed 80% of our agent's tools”](https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools).
The d0 team replaced a sprawl of specialized tools (schema lookup, query validation, retrieval, …)
with a **file system agent**: give a capable model a well-documented data layer and a couple of
primitives (`bash`, `grep`, `cat`) plus raw SQL, and get out of its way. The result was faster, cheaper,
and *more* accurate.

Football0 is the football-flavoured version of that idea:

- **No bespoke "find player", "get squad", "lookup value" tools.** The agent reads a legible semantic
  layer with the framework's built-in `read_file` / `grep` / `glob` / `bash` tools.
- **One authored tool: `query_database`** — read-only SQL for rankings and aggregations.
- The quality comes from the **data layer's documentation** (`SCHEMA.md`, `GLOSSARY.md`, per-club
  files), not from tool scaffolding.

## 2. Why Eve

[Eve](https://beta.eve.dev) (npm `eve`, CLI `eve`; formerly "Ash") is a filesystem-first framework for
**durable** backend agents. You author capabilities as files under `agent/`; Eve runs the model loop,
persists every session, and serves the agent over a stable HTTP contract and platform channels.

Key properties we lean on:

- **Default harness.** Every agent ships with `bash`, `read_file`, `write_file`, `glob`, `grep`,
  `web_fetch`, `web_search`, `todo`, `ask_question`, `agent` (delegate), `load_skill`,
  `connection_search`. The shell/file tools run in a per-agent **sandbox** rooted at `/workspace`.
- **Filesystem discovery.** Identity is path-derived — no `name` fields. A file at
  `agent/tools/query_database.ts` *is* the `query_database` tool.
- **Durability.** Turns checkpoint and resume; sessions survive across messages (and even sandbox VM
  shutdowns). Human-in-the-loop pauses are just tools that park the turn.
- **One deploy.** `withEve` runs the Next.js app and the Eve runtime as a single Vercel project.

### Authored surface (`agent/`)

```
agent/
├── agent.ts                     # model (claude-opus-4.8 via AI Gateway) + adaptive thinking
├── instructions/                # always-on system prompt, layered:
│   ├── 00-identity.md           #   who the agent is + the "less is more" philosophy
│   ├── 10-data-access.md        #   how to ground answers in the semantic layer
│   ├── 20-answer-modes.md       #   Customer vs Demo mode contract
│   └── 30-workflow.md           #   effort calibration, delegation, table formatting
├── tools/query_database.ts      # the ONLY authored tool: read-only SQL over Supabase
├── skills/                      # on-demand procedures (loaded via load_skill)
│   ├── scouting-report/
│   ├── transfer-market-analysis/
│   └── squad-comparison/
├── sandbox/
│   ├── sandbox.ts               # defaultBackend(): local in dev, Vercel Sandbox in prod
│   └── workspace/semantic-layer # SEEDED into /workspace at session start
├── channels/
│   ├── eve.ts                   # HTTP channel (public demo via none())
│   └── twilio.ts                # WhatsApp (+ SMS) via Twilio
└── lib/db.ts                    # read-only Postgres client + SQL guard (import-only)
```

## 3. The semantic layer

`agent/sandbox/workspace/semantic-layer/` is seeded into the sandbox at `/workspace/semantic-layer`.
It is the agent's knowledge base and the heart of answer quality:

- `README.md` — navigation + "how to answer well".
- `SCHEMA.md` — the canonical data model (every table + column + meaning). The agent reads this before
  writing SQL.
- `GLOSSARY.md` — football/market-value terminology and a "question → where to look" map.
- `clubs/<club-id>.md` — one file per club: identity + full squad table + transfer talk.
- `data/*.csv` and `data/*.json` — the same data for `grep`/`awk`/`jq`.

This mirrors d0's semantic model: the agent grounds business language in canonical definitions before
answering. Because the files are well-named and well-documented, the model navigates them like a human
analyst — no retrieval tool required.

## 4. Supabase — connection route evaluation

The brief asked us to **evaluate using an Eve _connection_ to reach Supabase first.** We did. Eve
offers three relevant routes:

1. **`defineMcpClientConnection`** to Supabase's hosted MCP server (`mcp.supabase.com`). Eve discovers
   the remote tools and brokers auth. *Trade-off:* it surfaces many general-purpose tools (the exact
   sprawl the blog argues against), needs a Supabase access token per environment, and gives less
   control over read-only safety and row caps.
2. **`defineOpenAPIConnection`** to the project's PostgREST OpenAPI document. Clean for CRUD-style
   access, but awkward for ad-hoc analytical SQL (ranking/aggregation), which is most of our queries.
3. **Vercel Connect** (`connect()` from `@vercel/connect/eve`) for *per-user* interactive OAuth on a
   connection. Excellent when each end-user brings their own warehouse credentials — overkill for a
   single shared demo database, it's in private beta, and `@vercel/connect@0.2.0` currently peers on
   `eve >= 0.8.2` (newer than the pinned `eve@0.7.4`).

**Decision: a single authored `query_database` tool** (`agent/tools/query_database.ts`) backed by a
read-only Postgres client (`agent/lib/db.ts`). Rationale, straight from the thesis:

- **Fewer tools.** One tightly-scoped tool instead of a connection's worth of generic ones.
- **Safety we own.** SQL is validated (single `SELECT`/`WITH` only, write/DDL keywords rejected) and
  executed inside a `set transaction read only` block, with a row cap.
- **Reliability for a live demo.** No token provisioning or beta dependency on the critical path.
- **Graceful fallback.** With no `DATABASE_URL`, the tool returns a notice and the agent answers from
  the filesystem CSV/JSON — the demo still works with zero infrastructure.

The MCP/Connect routes remain documented here as the path to take when end-users connect their *own*
data — the `connect("warehouse")` pattern from the Eve warehouse tutorial drops straight in.

### Schema & seed

`supabase/migrations/` defines the core football tables (`clubs`, `players`, `transfer_rumors`,
`news` + `club_value_ranking`) and additive Transfermarkt provenance columns. `scripts/ingest.mjs`
loads the synthetic demo dataset. `scripts/transfermarkt-scrape.mjs` creates a cached
Transfermarkt-derived JSON snapshot, and `scripts/import-transfermarkt.mjs` stages/imports it into
Supabase when deliberately run by the operator.

## 5. Dual answer modes

Two modes, one agent — see `agent/instructions/20-answer-modes.md`.

- **Customer mode** (default): clean, fan-facing answers. No mention of tools, files, or SQL.
- **Demo mode**: the same answer, then a `🔍 How I found this` section naming the files read, the exact
  SQL run, the reasoning/assumptions, and the sources — so the workshop audience sees the architecture
  work.

The web UI sends the active mode each turn via `useEveAgent({ prepareSend })` as `clientContext`
(`{ "mode": "customer" | "demo" }`), which Eve delivers as ephemeral per-turn context (never stored in
session history). On WhatsApp there's no toggle: it defaults to Customer mode, and a user can type
"demo mode" to switch for a turn.

## 6. The chat UI

`app/` + `components/` is a Next.js 16 + shadcn app using **Vercel AI Elements** (`conversation`,
`message`, `reasoning`, `tool`, `prompt-input`, `chain-of-thought`). `useEveAgent()` opens a durable
session, streams the reply, and projects the event stream into render-ready messages. We render:

- streamed **reasoning** (summarized extended thinking),
- every **tool call** with its input/output (so Demo mode is visible step-by-step),
- assistant markdown (tables, code) via `streamdown`,
- a **Customer / Demo** mode toggle and starter prompts.

## 7. Channels

- **`eve` HTTP channel** — what the browser talks to. Public for the demo via `none()`; swap in
  Auth.js/Clerk for a real deployment.
- **`twilio` channel** — WhatsApp (and SMS). Point your Twilio WhatsApp sender's inbound webhook at
  `/eve/v1/twilio/messages`. Inbound is gated by Twilio signature + an `allowFrom` allowlist.

> Note on "Vercel Connect for channels": Vercel Connect is for *connection* OAuth, not channels. The
> right way to put the agent on WhatsApp in Eve is the Twilio channel, which is what we use.

## 8. Deployment

`withEve(nextConfig)` makes the web app and Eve runtime deploy as **one** Vercel project: the web app
is public, the Eve runtime sits behind it on the same origin, and the sandbox runs on Vercel Sandbox.

```bash
vercel link
vercel deploy --prod
```

Set env vars in the Vercel project: a model credential is automatic via Vercel OIDC + AI Gateway for
gateway model ids; add `DATABASE_URL` (Supabase pooler) for SQL, and the Twilio vars for WhatsApp.
After deploy, the **Agent Runs** tab (Observability) shows every session's trace.

Smoke test:

```bash
curl https://<app>/eve/v1/health
curl -X POST https://<app>/eve/v1/session -H 'content-type: application/json' \
  -d '{"message":"Who is the most valuable player at Bayern?"}'
```
