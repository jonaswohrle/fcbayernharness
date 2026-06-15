# Transfermarkt Data Ingestion

Football0 can replace the old synthetic Bundesliga rows with a deliberate, cached Transfermarkt-derived snapshot. Scraping is never part of `dev`, `build`, or deployment.

## What It Collects

- Bundesliga clubs from the competition page.
- Club squad pages: player names, shirt numbers, positions, date of birth/age, nationality, current market value, contract year when listed, player profile URL, club URL, and source URL.
- Optional player profile pages: height, foot, contract, nationality, and position details. This is off unless you pass `--profiles` because it adds hundreds of requests.
- Optional rumors (`--rumors`): the **paginated** Bundesliga league rumor board (`/bundesliga/geruechte/wettbewerb/L1/page/N`), walked page by page and de-duplicated until a page adds no new rows. A single page only returns ~25 rows; pagination yields the whole board (~100). Each rumor captures player, current club + id/url, linked/interested club + id/url, age, market value when shown, probability/status, reporter/source + source URL, and date.
  - Add `--club-rumors` to **also** scrape each club's own rumor page (`/<club-slug>/geruechte/verein/<clubId>`) and merge into the same de-duplicated set.
- Optional transfers (`--transfers`): per-club transfers pages (`/<club-slug>/transfers/verein/<clubId>/saison_id/<season>/plus/1`), parsing both the **Arrivals** (`direction='in'`) and **Departures** (`direction='out'`) tables. Each row captures player + id/url, position, age, market value, the counterparty club (from-club for arrivals, to-club for departures) + id/url, fee in euros, loan flag, `transfer_type` (`permanent` | `loan` | `free` | `end_of_loan` | `unknown`), season, a date when present (mostly end-of-loan rows), and the Transfermarkt `transfer_id`.
- Provenance on imported rows: `data_source`, `source_url`, `transfermarkt_url`, `scraped_at`, `raw_transfermarkt`, and Transfermarkt IDs.

The importer does not invent missing match stats. Existing stat columns stay nullable or retain older values for matched players.

### Rumors vs transfers

- `transfer_rumors` = speculative links (probability/status). `transfers` = completed/confirmed business (fees, loans, arrivals/departures). They are separate tables; pick the right one.
- Transfermarkt does not expose a transfer **date** for most completed transfers, so `transfers.date` is usually `NULL`.
- A completed move can appear on two clubs (the seller's departure and the buyer's arrival). De-duplicate across clubs via `transfermarkt_transfer_id` when needed.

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

Smoke test transfers + paginated rumors for one club (verifies rumor coverage > a single page's 25 and produces transfer rows):

```bash
pnpm tm:scrape -- --max-clubs 1 --transfers --rumors --out data/transfermarkt/transfers-smoke.json
```

Parse cached HTML without network:

```bash
pnpm tm:scrape -- --offline --max-clubs 1 --out data/transfermarkt/smoke-offline.json
```

## Full Snapshot

Squads + paginated league rumors + all completed transfers (the recommended full run):

```bash
pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json --rumors --transfers
```

Add per-club rumor pages for maximum rumor coverage (more requests):

```bash
pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json --rumors --club-rumors --transfers
```

Squad pages + league rumors only:

```bash
pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json --rumors
```

Useful flags: `--max-rumor-pages N` caps league rumor pagination (default 25, `0` = no cap); `--delay-ms 3000` keeps the request spacing; `--refresh` re-fetches cached pages; `--offline` parses cache only.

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

The importer applies the base schema, the Transfermarkt provenance migration, and the `transfers` table migration (`20260614000004_transfers.sql`) by default. It upserts clubs, players, rumors, and transfers, reports counts for each (including `transfers`), and stores the full JSON snapshot in `transfermarkt_import_runs` for auditability and reprocessing. `--prune-synthetic` additionally removes stale `transfers` rows for imported clubs (records that vanished from Transfermarkt since the previous import).

## Refresh The Semantic Layer

After importing into Supabase, regenerate the agent metadata:

```bash
pnpm semantic:build
```

The semantic layer tells the agent to prefer `data_source = 'transfermarkt'` rows when the user asks for real Transfermarkt-derived data.
