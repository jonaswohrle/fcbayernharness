# Transfermarkt Data Ingestion

Football0 can replace the old synthetic Bundesliga rows with a deliberate, cached Transfermarkt-derived snapshot. Scraping is never part of `dev`, `build`, or deployment.

## What It Collects

- Bundesliga clubs from the competition page.
- Club squad pages: player names, shirt numbers, positions, date of birth/age, nationality, current market value, contract year when listed, player profile URL, club URL, and source URL.
- Optional player profile pages: height, foot, contract, nationality, and position details. This is off unless you pass `--profiles` because it adds hundreds of requests.
- Optional rumors page: best-effort transfer rumor rows with linked club, fee/probability when exposed in the table, source URL, and raw parsed cells.
- Provenance on imported rows: `data_source`, `source_url`, `transfermarkt_url`, `scraped_at`, `raw_transfermarkt`, and Transfermarkt IDs.

The importer does not invent missing match stats. Existing stat columns stay nullable or retain older values for matched players.

## Respectful Scraping

`https://www.transfermarkt.com/robots.txt` currently allows general `User-agent: *` crawling while disallowing named AI crawlers and some API/navigation paths. Treat the site carefully:

- Run the scraper manually only when you need a refresh.
- Keep the default sequential request pattern. Do not add concurrent fetching.
- Keep `--delay-ms` at `3000` or higher for full runs.
- Reuse the cache by default. Only pass `--refresh` for pages you deliberately want to re-request.
- Set a clear user agent if needed:

```bash
TRANSFERMARKT_USER_AGENT="football0 local data refresh (contact: you@example.com)" pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json
```

## Smoke Test

This fetches only the competition page and one club squad, then writes a local JSON snapshot. It does not touch Supabase.

```bash
pnpm tm:scrape -- --max-clubs 1 --out data/transfermarkt/smoke.json
```

Parse cached HTML without network:

```bash
pnpm tm:scrape -- --offline --max-clubs 1 --out data/transfermarkt/smoke-offline.json
```

## Full Snapshot

Squad pages only:

```bash
pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json --rumors
```

Include player profile pages for richer details. This is much slower and should be run sparingly:

```bash
pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025-profiles.json --rumors --profiles --delay-ms 3000
```

Limit profile pages for a test:

```bash
pnpm tm:scrape -- --max-clubs 1 --profiles --max-profiles 2 --out data/transfermarkt/profile-smoke.json
```

## Import Into Supabase

Validate the snapshot first:

```bash
pnpm tm:import -- --file data/transfermarkt/bundesliga-2025.json --dry-run
```

Upsert Transfermarkt rows and keep synthetic leftovers:

```bash
DATABASE_URL="postgresql://..." pnpm tm:import -- --file data/transfermarkt/bundesliga-2025.json
```

Deliberately prune older synthetic players/news/rumors for imported clubs after upserting Transfermarkt rows:

```bash
DATABASE_URL="postgresql://..." pnpm tm:import -- --file data/transfermarkt/bundesliga-2025.json --prune-synthetic
```

The importer applies the base schema and Transfermarkt provenance migration by default. It also stores the full JSON snapshot in `transfermarkt_import_runs` for auditability and reprocessing.

## Refresh The Semantic Layer

After importing into Supabase, regenerate the agent metadata:

```bash
pnpm semantic:build
```

The semantic layer tells the agent to prefer `data_source = 'transfermarkt'` rows when the user asks for real Transfermarkt-derived data.
