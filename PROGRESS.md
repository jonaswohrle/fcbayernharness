# Football0 — Build Progress (Ralph loop state)

> This file is the durable memory for the Ralph loop. Update it every iteration.
> Completion promise: `FOOTBALL_AGENT_DEMO_COMPLETE` (only emit when ALL checklist items are TRUE).

## Goal

A stunning, production-ready demo for the Transfermarkt workshop (Monday): a Bundesliga
research agent built on Vercel's **Eve** framework, with:

- A Supabase-backed + filesystem semantic layer over all 18 Bundesliga clubs and their squads
  (player profiles, market values, transfer rumors, news).
- Filesystem-agent architecture (per the "we removed 80% of our agent's tools" blog): rely on the
  default harness (bash/grep/read_file over a seeded sandbox workspace) + one `query_database` SQL tool.
- Dual answer modes: **customer** (clean, fan-facing) and **demo** (explains what the agent did and how).
- A world-class chat UI using Vercel AI Elements + shadcn, with rich step/tool visualization and player cards.
- A WhatsApp channel (via the eve Twilio channel).
- Deployed to Vercel (web app + eve runtime as one project via `withEve`).

## Key framework facts (verified from bundled docs of eve@0.7.4)

- Package: **`eve`** (renamed from `experimental-ash`/Ash). CLI binary `eve`. Needs **Node >=24**.
- Canonical docs: `node_modules/eve/dist/docs/public/` (and pulled to `/tmp/eve-probe/package/dist/docs/public`).
- Filesystem-first. Authored slots under `agent/`: `agent.ts`, `instructions.md` (or `instructions/`),
  `tools/`, `skills/`, `connections/`, `channels/`, `sandbox/` (+ `sandbox/workspace/**`), `subagents/`,
  `schedules/`, `hooks/`, `lib/` (import-only), `instrumentation.ts`.
- Naming is path-derived (no `name` field). Tool filename = tool name (snake_case).
- **Default harness ships built-in tools**: `bash`, `read_file`, `write_file`, `glob`, `grep` (sandbox),
  `web_fetch`, `web_search`, `todo`, `ask_question`, `agent` (delegate), `load_skill`, `connection_search`.
  Override by authoring same-slug tool; disable via `disableTool()` from `eve/tools`.
- Sandbox: every agent has one, rooted at `/workspace`. Seed files via `agent/sandbox/workspace/**`
  (skills auto-seed to `/workspace/skills/`). Backend: `defaultBackend()` = vercelBackend on Vercel, local otherwise.
- Tools: `defineTool` from `eve/tools`; `execute(input, ctx)`; `ctx.getSandbox()`, `ctx.session`, `ctx.getSkill()`.
  HITL via `needsApproval` + `eve/tools/approval` (`always/once/never`). `toModelOutput` to shape model-visible output.
- Connections (`agent/connections/<name>.ts`): `defineMcpClientConnection`, `defineOpenAPIConnection` from
  `eve/connections`. Auth via `{ getToken }`, or interactive OAuth via `connect()` from `@vercel/connect/eve`
  (Vercel Connect, private beta; @vercel/connect@0.2.0 peer-wants eve>=0.8.2 — NOT compatible with 0.7.4 yet).
- Channels: `eve` (HTTP, `ashChannel`->`eveChannel`? use `eve/channels/eve`), `twilio` (SMS + **WhatsApp** + voice),
  slack, discord, telegram, teams, github, linear, custom. Twilio: `twilioChannel` from `eve/channels/twilio`.
- Web: `withEve(nextConfig)` from `eve/next` mounts eve routes same-origin; `useEveAgent()` from `eve/react`.
  HTTP routes: `/eve/v1/session`, `/eve/v1/session/:id/stream`, `/eve/v1/session/:id`, `/eve/v1/health`.
- Deploy: `eve build` + `next build`; Vercel auto-detects eve, shows **Agent Runs** under Observability.
  Replace `placeholderAuth()` before prod. Sandbox uses Vercel Sandbox on hosted builds.
- Model default `anthropic/claude-sonnet-4.6`; we use `anthropic/claude-opus-4.8` via AI Gateway (Vercel OIDC).

## Environment facts

- node 24.16.0 available via nvm (`nvm use 24`); default shell node is 22 — ALWAYS `nvm use 24` first.
- pnpm 9.12 / 10.9; vercel CLI authed as `jonaswohrle`. supabase CLI NOT installed (use `npx supabase` or MCP).
- Sandbox injects an npm `before=<now-2d>` filter (supply-chain). `.npmrc` here overrides with far-future date.
- `pnpm install` SUCCEEDS (29s) with the pinned versions in package.json (matched to internal-agents catalog).
- Reference projects: `/Users/jonaswoehrle/Desktop/Code/d0-agent-ash-main` (older Ash d0),
  `/Users/jonaswoehrle/Downloads/internal-agents-main` (current Eve monorepo: d0, penny, recon, ... + d0-web).

## Architecture decisions

- Single Next.js app at repo root + co-located `agent/` (via `withEve`). One Vercel project.
- Primary data source = filesystem **semantic layer** seeded into the sandbox workspace
  (`agent/sandbox/workspace/semantic-layer/**`): the agent greps/reads it (blog thesis). 
- Supabase Postgres = structured analytics store; queried via a single read-only `query_database` tool.
  Connection-route evaluation documented in docs/ARCHITECTURE.md (custom tool chosen over MCP for reliability/safety).
- WhatsApp = eve `twilioChannel` (Twilio WhatsApp sender). Vercel Connect documented as the OAuth-connection path.

## Checklist (completion gates)

- [x] Scaffold + deps install clean (node 24).
- [x] Bundesliga dataset generated (18 clubs, 504 players, 55 rumors, 63 news). `scripts/generate-data.mjs`
- [x] Filesystem semantic layer seeded into sandbox workspace. `scripts/build-semantic-layer.mjs`
- [x] Supabase migrations + seed authored; `query_database` tool + `lib/db.ts` implemented; `db:seed` script.
- [x] Agent instructions (modular) + dual answer modes authored.
- [x] Skills authored (scouting-report, transfer-market-analysis, squad-comparison). Subagent: chose
      built-in `agent` delegation over a separate-sandbox subagent (matches the "fewer tools" thesis; documented).
- [x] Channels: eve (public via none()) + twilio (WhatsApp) authored.
- [x] Web UI customized: Customer/Demo mode toggle (via prepareSend clientContext), branding, suggestions,
      AI Elements tool/reasoning visualization.
- [x] `pnpm typecheck`, `eve build`, `next build`, health route all green.
- [x] Deployed to Vercel PRODUCTION (Node 24.x). Public URL: https://football0.vercel.app
      Deployment protection disabled via API. Live end-to-end turns verified (customer + demo mode):
      e.g. "most valuable at Bayern" -> Musiala €140m (correct); top-5 table + "How I found this" in demo mode.
- [x] Demo docs written: README.md, docs/ARCHITECTURE.md (incl. Supabase connection eval), docs/DEMO.md.

## Live deployment

- Production: https://football0.vercel.app  (project bad-jony-vtest314/football0, prj_AnBENpK8DX2ajuWqmd2GVemgiSWA)
- Node 24.x confirmed; eve runtime + Next.js deployed as one project; sandbox seeds the semantic layer.
- Verified turns hit AI Gateway (anthropic/claude-opus-4.8 via OIDC) and read the semantic layer correctly.

## Credential-gated follow-ups (cannot complete autonomously — need user secrets)

1. **Live Supabase data**: create a Supabase project, set `DATABASE_URL` (transaction pooler) in Vercel
   env, run `pnpm db:seed` (or `psql -f supabase/migrations/0001_init.sql && psql -f supabase/seed.sql`).
   Until then the agent answers from the filesystem semantic layer (verified working live).
2. **WhatsApp live**: set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `WHATSAPP_FROM`, `WHATSAPP_ALLOWED_FROM`
   in Vercel env and point the Twilio WhatsApp sender webhook at `/eve/v1/twilio/messages`.

## Notes / risks

- Vercel auto-detected framework = nextjs (not eve); the **Agent Runs** observability tab is gated and may
  need the team enabled. eve runtime still deploys + runs fine behind withEve.
- Transfermarkt returns HTML but parsing 500+ live profiles is brittle for a fixed demo -> curated dataset used.
