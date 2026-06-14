#!/usr/bin/env node
// Profile Supabase and generate the definitional semantic model under
// agent/sandbox/workspace/semantic-layer/ — no row data committed to the repo.
//
//   DATABASE_URL="postgresql://..." node scripts/build-semantic-model.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SL = join(ROOT, "agent", "sandbox", "workspace", "semantic-layer");
const SEASON = "2025/26";

const url =
  process.env.DATABASE_URL ??
  process.env.SUPABASE_DB_URL ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL;

if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 30 });

function yamlQuote(s) {
  if (s == null) return '""';
  const str = String(s);
  if (/[:#\[\]{}&*!|>'"%@`]/.test(str) || str.includes("\n")) {
    return `"${str.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return str.includes(" ") ? `"${str}"` : str;
}

function yamlList(items, indent = 2) {
  const pad = " ".repeat(indent);
  return items.map((i) => `${pad}- ${typeof i === "string" ? yamlQuote(i) : i}`).join("\n");
}

async function profileColumn(table, column, type = "text") {
  const [{ count }] = await sql`select count(*)::int as count from public.${sql(table)}`;
  const [{ nulls }] =
    await sql`select count(*)::int as nulls from public.${sql(table)} where ${sql(column)} is null`;
  const distinct =
    type === "numeric"
      ? await sql`select min(${sql(column)})::text as min, max(${sql(column)})::text as max from public.${sql(table)} where ${sql(column)} is not null`
      : null;
  let sampleValues = [];
  if (type === "text") {
    sampleValues = await sql`
      select distinct ${sql(column)} as v from public.${sql(table)}
      where ${sql(column)} is not null order by ${sql(column)} limit 8
    `;
  }
  return {
    rowCount: count,
    distinctCount: count - nulls + (nulls > 0 ? 0 : 0),
    nullCount: nulls,
    min: distinct?.[0]?.min,
    max: distinct?.[0]?.max,
    sampleValues: sampleValues.map((r) => r.v),
  };
}

async function distinctCount(table, column) {
  const [{ c }] =
    await sql`select count(distinct ${sql(column)})::int as c from public.${sql(table)} where ${sql(column)} is not null`;
  return c;
}

try {
  const [{ clubs }] = await sql`select count(*)::int as clubs from public.clubs`;
  const [{ players }] = await sql`select count(*)::int as players from public.players`;
  const [{ rumors }] = await sql`select count(*)::int as rumors from public.transfer_rumors`;
  const [{ news }] = await sql`select count(*)::int as news from public.news`;

  if (clubs === 0) {
    console.error("Database is empty. Run `node scripts/ingest.mjs` first.");
    process.exit(1);
  }

  mkdirSync(join(SL, "entities"), { recursive: true });
  mkdirSync(join(SL, "guides"), { recursive: true });

  const clubNames = (await sql`select name from public.clubs order by squad_market_value_eur desc limit 5`).map(
    (r) => r.name,
  );
  const positions = (await sql`select distinct position_group as v from public.players order by v`).map(
    (r) => r.v,
  );
  const topPlayer = await sql`select name, market_value_eur from public.players order by market_value_eur desc limit 1`;

  // ---- catalog.yml ----
  writeFileSync(
    join(SL, "catalog.yml"),
    `# Bundesliga semantic catalog (${SEASON})
# Start here to discover entities. Full field detail lives in entities/*.yml.

entities:
  - name: clubs
    grain: one row per Bundesliga club
    table: public.clubs
    description: |
      All ${clubs} Bundesliga clubs with squad aggregates — total market value, average age,
      foreigners count, manager, stadium, plus Transfermarkt provenance when imported.
    sample_questions:
      - Which club has the highest squad market value?
      - Compare Bayern and Dortmund by squad value and average age.
      - How many foreigners does each club have?
    use_for:
      - Club identity, stadium, manager lookups.
      - Squad-value rankings and club comparisons.
      - Joining players to their club aggregates.
    do_not_use_for:
      - Individual player stats (use players entity).
      - Transfer rumors (use transfer_rumors).
    join_hints:
      - "players.club_id -> clubs.id"
    dimensions:
      - id
      - name
      - short_name
      - city
      - stadium
      - manager
      - captain
    measures:
      - squad_market_value_eur
      - average_age
      - foreigners
      - squad_size

  - name: players
    grain: one row per player in a Bundesliga squad
    table: public.players
    description: |
      All ${players} players — the primary entity. Market values, contracts, positions,
      nationality, optional stats, and Transfermarkt source URLs/provenance.
    sample_questions:
      - Who are the 10 most valuable U21 players?
      - Top scorers this season?
      - Which players have contracts expiring in 2026?
      - Scout report for ${topPlayer[0]?.name ?? "a player"}.
    use_for:
      - Player lookups, scouting, value rankings, stat leaders.
      - Filtering by age, position, nationality, contract year.
      - Joining to clubs and transfer rumors.
    do_not_use_for:
      - Club-level aggregates without GROUP BY (use clubs or aggregate in SQL).
    join_hints:
      - "players.club_id -> clubs.id"
      - "transfer_rumors.player_id -> players.id"
    dimensions:
      - id
      - name
      - club_id
      - club_name
      - position
      - position_group
      - nationality_name
      - is_marquee
      - is_captain
    measures:
      - market_value_eur
      - age
      - appearances
      - goals
      - assists

  - name: transfer_rumors
    grain: one row per transfer rumor or contract-extension report
    table: public.transfer_rumors
    description: |
      ${rumors} transfer rumors with linked clubs, fee estimates, probability/status when
      available, and source attribution. Transfermarkt-imported rows carry source_url,
      transfermarkt_url, scraped_at, and raw_transfermarkt provenance.
    sample_questions:
      - Which players are most likely to leave this window?
      - Latest rumors about ${topPlayer[0]?.name ?? "a star player"}?
      - Highest-probability transfers to foreign clubs?
    use_for:
      - Transfer-market questions, rumor boards, fee estimates.
    do_not_use_for:
      - Confirmed transfers (this is rumor data only).
    join_hints:
      - "transfer_rumors.player_id -> players.id"
      - "transfer_rumors.current_club_id -> clubs.id"
    dimensions:
      - player_name
      - current_club
      - linked_club
      - type
      - status
      - source
    measures:
      - fee_estimate_eur
      - probability_pct

  - name: news
    grain: one row per news headline
    table: public.news
    description: |
      ${news} news items — match results, transfers, injuries, contract updates, market-value changes.
    sample_questions:
      - Latest transfer news?
      - Recent match results?
      - Injury updates for a club?
    use_for:
      - Headlines, recent events, news feeds by category or club.
    do_not_use_for:
      - Detailed stats (use players).
    join_hints:
      - "news.club_id -> clubs.id"
      - "news.player_id -> players.id"
    dimensions:
      - category
      - headline
      - source
      - date
    measures: []
`,
  );

  // ---- metrics.yml ----
  const totalValue = await sql`select sum(squad_market_value_eur)::bigint as v from public.clubs`;
  writeFileSync(
    join(SL, "metrics.yml"),
    `# Canonical Bundesliga metrics (${SEASON})
# Use these definitions for consistent aggregations in SQL and charts.

metrics:
  - id: squad_market_value
    label: Squad Market Value
    description: Sum of all player market_value_eur for a club, in euros.
    formula: "SUM(players.market_value_eur) GROUP BY club_id — or use clubs.squad_market_value_eur"
    unit: eur
    objective: maximize
    sql_hint: "SELECT name, squad_market_value_eur FROM clubs ORDER BY squad_market_value_eur DESC"

  - id: avg_squad_age
    label: Average Squad Age
    description: Mean age of players in a squad during ${SEASON}.
    formula: "AVG(players.age) GROUP BY club_id — or use clubs.average_age"
    unit: years
    objective: contextual
    sql_hint: "SELECT name, average_age FROM clubs ORDER BY average_age"

  - id: goal_contributions
    label: Goal Contributions
    description: Goals plus assists — primary attacking output metric.
    formula: "goals + assists"
    unit: count
    objective: maximize
    sql_hint: "SELECT name, goals + assists AS contributions FROM players WHERE position_group != 'Goalkeeper' ORDER BY contributions DESC"

  - id: foreigners_share
    label: Foreigners Share
    description: Non-German players as a share of squad size.
    formula: "foreigners / squad_size — or COUNT(*) FILTER (WHERE nationality != 'DE') / COUNT(*)"
    unit: percent
    objective: contextual
    sql_hint: "SELECT name, foreigners, squad_size, ROUND(100.0 * foreigners / squad_size, 1) AS pct FROM clubs"

  - id: contract_years_remaining
    label: Contract Years Remaining
    description: Years until contract expiry (contract_until - current year).
    formula: "contract_until - 2026"
    unit: years
    objective: minimize_for_expiry_risk
    sql_hint: "SELECT name, contract_until FROM players WHERE contract_until <= 2026 ORDER BY market_value_eur DESC"

  - id: value_per_goal
    label: Value per Goal
    description: Market value divided by goals scored — efficiency lens (use with caution for GKs/defenders).
    formula: "market_value_eur / NULLIF(goals, 0)"
    unit: eur_per_goal
    objective: minimize
    sql_hint: "SELECT name, market_value_eur, goals FROM players WHERE goals > 0 ORDER BY market_value_eur / goals"

  - id: marquee_count
    label: Marquee Players
    description: Players with market_value_eur >= €30m (is_marquee = true).
    formula: "COUNT(*) WHERE is_marquee = true"
    unit: count
    objective: maximize
    sql_hint: "SELECT club_name, COUNT(*) FROM players WHERE is_marquee GROUP BY club_name ORDER BY count DESC"
`,
  );

  // ---- glossary.yml ----
  writeFileSync(
    join(SL, "glossary.yml"),
    `# Football & data terminology (${SEASON})

terms:
  market_value:
    definition: |
      Transfermarkt-style estimated transfer fee in euros (market_value_eur column).
      Not a guaranteed sale price — a consensus estimate for demo purposes.
    related: [players.market_value_eur, metrics.squad_market_value]

  marquee:
    definition: |
      A player with market_value_eur >= €30,000,000 (is_marquee = true).
      Typically the squad's star assets and transfer-rumor subjects.
    related: [players.is_marquee]

  position_group:
    definition: |
      Rolled-up position: Goalkeeper, Defender, Midfield, Attack.
      Use position_group for squad-shape questions; use position for detailed role.
    values: ${JSON.stringify(positions)}

  u21:
    definition: |
      Player aged 21 or under during the ${SEASON} season (age <= 21).
    sql: "WHERE age <= 21"

  expiring_contract:
    definition: |
      Contract expiring at end of June in the given year (contract_until column).
      "Expiring soon" usually means contract_until <= 2026 for this snapshot.
    sql: "WHERE contract_until <= 2026"

  foreigners:
    definition: |
      Non-German nationality (nationality != 'DE'). clubs.foreigners is pre-aggregated;
      for player-level use nationality column.
    related: [clubs.foreigners, players.nationality]

  mid_season_snapshot:
    definition: |
      Stats (appearances, goals, assists) reflect a mid-season snapshot (~matchday 21 of 34),
      not final season totals.
    related: [players.appearances, players.goals, players.assists]

  rumour_status:
    definition: |
      Transfer rumor confidence tier: speculative (<40%), concrete (40-69%), advanced (>=70%).
      Derived from probability_pct in transfer_rumors.
    related: [transfer_rumors.status, transfer_rumors.probability_pct]

  fee_estimate:
    definition: |
      Estimated transfer fee in euros (fee_estimate_eur). Zero for contract extensions.
    related: [transfer_rumors.fee_estimate_eur]
`,
  );

  // Profile helpers for entities
  const playerCount = players;
  const mvMin = (await sql`select min(market_value_eur)::bigint as v from public.players`)[0].v;
  const mvMax = (await sql`select max(market_value_eur)::bigint as v from public.players`)[0].v;
  const ageMin = (await sql`select min(age)::int as v from public.players`)[0].v;
  const ageMax = (await sql`select max(age)::int as v from public.players`)[0].v;
  const clubIds = (await sql`select id from public.clubs order by id limit 5`).map((r) => r.id);
  const natSamples = (await sql`select distinct nationality_name as v from public.players order by v limit 8`).map(
    (r) => r.v,
  );

  // ---- entities/clubs.yml ----
  writeFileSync(
    join(SL, "entities", "clubs.yml"),
    `name: clubs
type: dim_table
table: public.clubs
grain: one row per Bundesliga club (${clubs} rows)
description: |
      Club dimension with pre-computed squad aggregates and Transfermarkt provenance fields.
use_for:
  - Club lookups, squad-value rankings, manager/stadium info.
  - Joining player facts to club context.
do_not_use_for:
  - Player-level stats without joining players.
sample_questions:
  - Which clubs have the highest squad market value?
  - Compare ${clubNames.slice(0, 2).join(" and ")}.
joins:
  - target_entity: players
    relationship: one_to_many
    join_columns:
      from: id
      to: club_id
dimensions:
  - name: id
    sql: id
    type: string
    description: URL slug primary key, e.g. bayern-munich
    profile:
      distinct_count: ${clubs}
      sample_values:
${yamlList(clubIds, 8)}
  - name: name
    sql: name
    type: string
    description: Full club name
  - name: short_name
    sql: short_name
    type: string
    description: Display abbreviation
  - name: manager
    sql: manager
    type: string
    description: Head coach for ${SEASON}
  - name: captain
    sql: captain
    type: string
    description: Club captain (player name)
  - name: data_source
    sql: data_source
    type: string
    description: synthetic or transfermarkt
  - name: transfermarkt_url
    sql: transfermarkt_url
    type: string
    description: Transfermarkt club page URL when imported
measures:
  - name: squad_market_value_eur
    sql: squad_market_value_eur
    type: sum
    description: Total squad market value in euros
  - name: average_age
    sql: average_age
    type: avg
    description: Mean squad age
  - name: foreigners
    sql: foreigners
    type: sum
    description: Count of non-German players
  - name: squad_size
    sql: squad_size
    type: count
    description: Players in squad
`,
  );

  // ---- entities/players.yml ----
  writeFileSync(
    join(SL, "entities", "players.yml"),
    `name: players
type: fact_table
table: public.players
grain: one row per player (${playerCount} rows)
description: |
  Primary fact table — every player with market value, contract, position, nationality,
  optional stats, and Transfermarkt profile/source fields when imported.
use_for:
  - Scouting, rankings, filters, stat leaders, contract tracking.
do_not_use_for:
  - Rumor probability (use transfer_rumors).
sample_questions:
  - Top 10 most valuable players?
  - Best U21 talents?
  - Top scorers?
joins:
  - target_entity: clubs
    relationship: many_to_one
    join_columns:
      from: club_id
      to: id
  - target_entity: transfer_rumors
    relationship: one_to_many
    join_columns:
      from: id
      to: player_id
dimensions:
  - name: id
    sql: id
    type: string
    description: "<club-id>__<name-slug>"
  - name: name
    sql: name
    type: string
    description: Player full name
  - name: club_name
    sql: club_name
    type: string
    description: Denormalized club name
  - name: position
    sql: position
    type: string
    description: Detailed position (Centre-Forward, Left-Back, etc.)
  - name: position_group
    sql: position_group
    type: string
    description: Goalkeeper | Defender | Midfield | Attack
    profile:
      sample_values:
${yamlList(positions, 8)}
  - name: nationality_name
    sql: nationality_name
    type: string
    description: Country name
    profile:
      sample_values:
${yamlList(natSamples, 8)}
  - name: is_marquee
    sql: is_marquee
    type: boolean
    description: true when market_value_eur >= 30m
  - name: is_captain
    sql: is_captain
    type: boolean
    description: Club captain flag
  - name: data_source
    sql: data_source
    type: string
    description: synthetic or transfermarkt
  - name: transfermarkt_url
    sql: transfermarkt_url
    type: string
    description: Transfermarkt player profile URL when imported
measures:
  - name: market_value_eur
    sql: market_value_eur
    type: sum
    description: Current market value in euros
    profile:
      min: ${mvMin}
      max: ${mvMax}
  - name: age
    sql: age
    type: avg
    description: Age during ${SEASON}
    profile:
      min: ${ageMin}
      max: ${ageMax}
  - name: goals
    sql: goals
    type: sum
    description: League goals (mid-season)
  - name: assists
    sql: assists
    type: sum
    description: League assists (mid-season)
  - name: appearances
    sql: appearances
    type: sum
    description: League appearances (mid-season)
`,
  );

  const rumorStatuses = (await sql`select distinct status as v from public.transfer_rumors`).map((r) => r.v);
  const newsCategories = (await sql`select distinct category as v from public.news order by v`).map((r) => r.v);

  writeFileSync(
    join(SL, "entities", "transfer_rumors.yml"),
    `name: transfer_rumors
type: fact_table
table: public.transfer_rumors
grain: one row per rumor (${rumors} rows)
description: Transfer and contract-extension rumors with fees/probability when available and source provenance.
use_for:
  - Transfer-market analysis, rumor boards, likely departures.
do_not_use_for:
  - Confirmed deals or official announcements.
sample_questions:
  - Most likely departures?
  - Rumors about a specific player?
joins:
  - target_entity: players
    relationship: many_to_one
    join_columns:
      from: player_id
      to: id
dimensions:
  - name: player_name
    sql: player_name
    type: string
  - name: current_club
    sql: current_club
    type: string
  - name: linked_club
    sql: linked_club
    type: string
  - name: type
    sql: type
    type: string
    description: transfer | loan | contract_extension
  - name: status
    sql: status
    type: string
    profile:
      sample_values:
${yamlList(rumorStatuses, 8)}
  - name: data_source
    sql: data_source
    type: string
    description: synthetic or transfermarkt
  - name: source_url
    sql: source_url
    type: string
    description: Transfermarkt listing URL or other source page
measures:
  - name: fee_estimate_eur
    sql: fee_estimate_eur
    type: sum
    description: Estimated fee in euros (0 for extensions)
  - name: probability_pct
    sql: probability_pct
    type: avg
    description: Likelihood 0-100
`,
  );

  writeFileSync(
    join(SL, "entities", "news.yml"),
    `name: news
type: fact_table
table: public.news
grain: one row per headline (${news} rows)
description: News feed — matches, transfers, injuries, contracts, market-value updates.
use_for:
  - Recent headlines by club, player, or category.
do_not_use_for:
  - Detailed statistics.
sample_questions:
  - Latest transfer news?
  - Match results for a club?
dimensions:
  - name: category
    sql: category
    type: string
    profile:
      sample_values:
${yamlList(newsCategories, 8)}
  - name: headline
    sql: headline
    type: string
  - name: date
    sql: date
    type: date
  - name: source
    sql: source
    type: string
measures: []
`,
  );

  // ---- guides ----
  writeFileSync(
    join(SL, "guides", "market-values.md"),
    `# Market values guide (${SEASON})

- All values in **euros** (\`market_value_eur\`). Display as €m (divide by 1e6).
- Prefer \`data_source = 'transfermarkt'\` rows for real scraped data when present.
- **Marquee** threshold: ≥ €30m (\`is_marquee = true\`).
- Club totals: use \`clubs.squad_market_value_eur\` or \`SUM(players.market_value_eur)\`.
- Rank players: \`ORDER BY market_value_eur DESC\`.
- Value changes: check \`news\` where \`category = 'market_value'\`.
`,
  );

  writeFileSync(
    join(SL, "guides", "transfers.md"),
    `# Transfers & rumors guide

- \`transfer_rumors\` holds rumor rows — not confirmed transfers.
- Transfermarkt-imported rows have \`data_source = 'transfermarkt'\`, \`source_url\`, \`transfermarkt_url\`, \`scraped_at\`, and raw HTML-derived provenance in \`raw_transfermarkt\`.
- **status**: speculative (<40%), concrete (40-69%), advanced (≥70%) from \`probability_pct\`.
- **type**: transfer, loan, contract_extension.
- Join to \`players\` on \`player_id\` for full profile context.
- Foreign suitors appear as plain-text \`linked_club\` names.
`,
  );

  writeFileSync(
    join(SL, "guides", "positions.md"),
    `# Positions guide

- **position_group**: Goalkeeper, Defender, Midfield, Attack — use for squad shape.
- **position**: detailed role (Centre-Forward, Left-Back, Defensive Midfield, …).
- Goalkeeper stats: clean_sheets, goals_conceded (not goals/assists).
- For "forwards" filter: \`position_group = 'Attack'\` or detailed positions with Forward/Striker.
`,
  );

  writeFileSync(
    join(SL, "guides", "squad-building.md"),
    `# Squad building guide

Compare clubs on:
- **Value**: \`squad_market_value_eur\`
- **Age profile**: \`average_age\` — younger = more development upside
- **International mix**: \`foreigners\` / \`squad_size\`
- **Star power**: COUNT marquee players per club
- **Contract risk**: players with \`contract_until <= 2026\`

Use \`club_value_ranking\` view for a pre-sorted value leaderboard.
`,
  );

  // ---- README.md & SCHEMA.md ----
  writeFileSync(
    join(SL, "README.md"),
    `# Bundesliga Semantic Layer (${SEASON})

**This directory contains definitions only — no row data.** All football rows live in Supabase Postgres.
The agent grounds here first, then queries the database with \`query_database\`.

## Source hierarchy (read in this order)

1. \`catalog.yml\` — discover entities and sample questions
2. \`metrics.yml\` — canonical metric definitions and SQL hints
3. \`glossary.yml\` — terminology (market value, marquee, U21, …)
4. \`entities/*.yml\` — full schema, joins, profiled sample values
5. \`guides/*.md\` — domain playbooks
6. \`SCHEMA.md\` — quick SQL reference
7. **\`query_database\`** — read-only SQL against Supabase (the only data path for rows)

## Layout

| Path | Purpose |
| --- | --- |
| \`catalog.yml\` | Entity inventory |
| \`metrics.yml\` | KPI definitions |
| \`glossary.yml\` | Terms |
| \`entities/\` | Per-table schema + profiles |
| \`guides/\` | Domain guides |
| \`SCHEMA.md\` | SQL quick reference |

## How to explore (sandbox)

\`\`\`bash
cat /workspace/semantic-layer/catalog.yml
grep -i "marquee" /workspace/semantic-layer/glossary.yml
cat /workspace/semantic-layer/entities/players.yml
\`\`\`

Then run SQL via \`query_database\`. Never invent numbers — if the DB is unavailable, say so.

> Dataset: ${clubs} clubs, ${players} players, ${rumors} rumors, ${news} news items in Supabase. Prefer Transfermarkt-imported rows via \`data_source = 'transfermarkt'\` when available.
`,
  );

  writeFileSync(
    join(SL, "SCHEMA.md"),
    `# SQL Schema Reference (${SEASON})

All data is in Supabase \`public\` schema. Use \`query_database\` — read-only SELECT/WITH only.

## clubs (${clubs} rows)
\`id\`, \`name\`, \`short_name\`, \`city\`, \`stadium\`, \`stadium_capacity\`, \`founded\`, \`nickname\`,
\`primary_color\`, \`secondary_color\`, \`manager\`, \`season\`, \`squad_size\`, \`squad_market_value_eur\`,
\`average_age\`, \`foreigners\`, \`captain\`, \`transfermarkt_club_id\`, \`transfermarkt_url\`,
\`source_url\`, \`data_source\`, \`scraped_at\`, \`raw_transfermarkt\`

## players (${players} rows)
\`id\`, \`name\`, \`club_id\`, \`club_name\`, \`position\`, \`position_group\`, \`shirt_number\`,
\`date_of_birth\`, \`age\`, \`nationality\`, \`nationality_name\`, \`height_cm\`, \`foot\`,
\`market_value_eur\`, \`contract_until\`, \`joined_year\`, \`joined_from\`, \`is_captain\`, \`is_marquee\`,
\`appearances\`, \`goals\`, \`assists\`, \`minutes\`, \`yellow_cards\`, \`red_cards\`, \`clean_sheets\`, \`goals_conceded\`,
\`transfermarkt_player_id\`, \`transfermarkt_url\`, \`source_url\`, \`data_source\`, \`scraped_at\`, \`raw_transfermarkt\`

## transfer_rumors (${rumors} rows)
\`id\`, \`player_id\`, \`player_name\`, \`current_club\`, \`current_club_id\`, \`linked_club\`,
\`type\`, \`fee_estimate_eur\`, \`probability_pct\`, \`status\`, \`source\`, \`date\`, \`summary\`,
\`transfermarkt_rumor_id\`, \`transfermarkt_url\`, \`linked_club_url\`, \`source_url\`, \`data_source\`,
\`scraped_at\`, \`raw_transfermarkt\`

## news (${news} rows)
\`id\`, \`date\`, \`category\`, \`club_id\`, \`player_id\`, \`headline\`, \`summary\`, \`source\`,
\`source_url\`, \`data_source\`, \`scraped_at\`, \`raw_transfermarkt\`

## view: club_value_ranking
Pre-sorted squad value leaderboard: \`id\`, \`name\`, \`squad_market_value_eur\`, \`average_age\`, \`foreigners\`

## Example queries

\`\`\`sql
-- Top 10 most valuable players
SELECT name, club_name, market_value_eur, age, position
FROM players ORDER BY market_value_eur DESC LIMIT 10;

-- U21 gems
SELECT name, club_name, market_value_eur, age
FROM players WHERE age <= 21 ORDER BY market_value_eur DESC LIMIT 10;

-- Squad value ranking
SELECT * FROM club_value_ranking;

-- Likely departures
SELECT player_name, current_club, linked_club, probability_pct, fee_estimate_eur
FROM transfer_rumors WHERE type = 'transfer' ORDER BY probability_pct DESC LIMIT 10;
\`\`\`
`,
  );

  // Remove old GLOSSARY.md if we're replacing with glossary.yml
  console.log(`Semantic model written to ${SL}`);
  console.log(`  catalog.yml, metrics.yml, glossary.yml`);
  console.log(`  entities/ (4 files), guides/ (4 files), README.md, SCHEMA.md`);
} catch (error) {
  console.error("Build failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
