#!/usr/bin/env node
// Generate the Bundesliga demo dataset and upsert directly into Supabase.
// No data files are written to the repo — Supabase is the single source of truth.
//
//   DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres" node scripts/ingest.mjs
//
// Idempotent: uses INSERT ... ON CONFLICT DO UPDATE for all tables.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { generateDataset } from "./lib/generate-dataset.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const url =
  process.env.DATABASE_URL ??
  process.env.SUPABASE_DB_URL ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL;

if (!url) {
  console.error("DATABASE_URL is not set. Point it at your Supabase Postgres (transaction pooler).");
  process.exit(1);
}

const migration = readFileSync(
  join(ROOT, "supabase", "migrations", "20260613000001_init.sql"),
  "utf8",
);
const transfermarktMigration = readFileSync(
  join(ROOT, "supabase", "migrations", "20260614000003_transfermarkt_source.sql"),
  "utf8",
);

const sql = postgres(url, { max: 1, prepare: false });

function fmtEUR(v) {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 2)}m`;
  if (v >= 1_000) return `€${Math.round(v / 1_000)}k`;
  return `€${v}`;
}

try {
  console.log("Applying schema migration…");
  await sql.unsafe(migration);
  await sql.unsafe(transfermarktMigration);

  console.log("Generating dataset…");
  const { clubs, players, rumors, news, meta } = generateDataset();

  console.log(`Upserting ${clubs.length} clubs…`);
  for (const c of clubs) {
    await sql`
      insert into public.clubs (
        id, name, short_name, city, stadium, stadium_capacity, founded, nickname,
        primary_color, secondary_color, manager, season, squad_size,
        squad_market_value_eur, average_age, foreigners, captain
      ) values (
        ${c.id}, ${c.name}, ${c.short_name}, ${c.city}, ${c.stadium}, ${c.stadium_capacity},
        ${c.founded}, ${c.nickname}, ${c.primary_color}, ${c.secondary_color}, ${c.manager},
        ${c.season}, ${c.squad_size}, ${c.squad_market_value_eur}, ${c.average_age},
        ${c.foreigners}, ${c.captain}
      )
      on conflict (id) do update set
        name = excluded.name,
        short_name = excluded.short_name,
        squad_size = excluded.squad_size,
        squad_market_value_eur = excluded.squad_market_value_eur,
        average_age = excluded.average_age,
        foreigners = excluded.foreigners,
        captain = excluded.captain,
        manager = excluded.manager
    `;
  }

  console.log(`Upserting ${players.length} players…`);
  for (const p of players) {
    const s = p.stats;
    await sql`
      insert into public.players (
        id, name, club_id, club_name, position, position_group, shirt_number,
        date_of_birth, age, nationality, nationality_name, height_cm, foot,
        market_value_eur, contract_until, joined_year, joined_from,
        is_captain, is_marquee, appearances, goals, assists, minutes,
        yellow_cards, red_cards, clean_sheets, goals_conceded
      ) values (
        ${p.id}, ${p.name}, ${p.club_id}, ${p.club_name}, ${p.position}, ${p.position_group},
        ${p.shirt_number}, ${p.date_of_birth}, ${p.age}, ${p.nationality}, ${p.nationality_name},
        ${p.height_cm}, ${p.foot}, ${p.market_value_eur}, ${p.contract_until}, ${p.joined_year},
        ${p.joined_from}, ${p.is_captain}, ${p.is_marquee},
        ${s.appearances}, ${s.goals ?? null}, ${s.assists ?? null}, ${s.minutes ?? null},
        ${s.yellow_cards ?? null}, ${s.red_cards ?? null},
        ${s.clean_sheets ?? null}, ${s.goals_conceded ?? null}
      )
      on conflict (id) do update set
        market_value_eur = excluded.market_value_eur,
        age = excluded.age,
        appearances = excluded.appearances,
        goals = excluded.goals,
        assists = excluded.assists,
        is_captain = excluded.is_captain
    `;
  }

  console.log(`Upserting ${rumors.length} transfer rumors…`);
  for (const r of rumors) {
    await sql`
      insert into public.transfer_rumors (
        id, player_id, player_name, current_club, current_club_id, linked_club,
        type, fee_estimate_eur, probability_pct, status, source, date, summary
      ) values (
        ${r.id}, ${r.player_id}, ${r.player_name}, ${r.current_club}, ${r.current_club_id},
        ${r.linked_club}, ${r.type}, ${r.fee_estimate_eur}, ${r.probability_pct},
        ${r.status}, ${r.source}, ${r.date}, ${r.summary}
      )
      on conflict (id) do update set
        probability_pct = excluded.probability_pct,
        status = excluded.status,
        summary = excluded.summary
    `;
  }

  console.log(`Upserting ${news.length} news items…`);
  for (const n of news) {
    await sql`
      insert into public.news (
        id, date, category, club_id, player_id, headline, summary, source
      ) values (
        ${n.id}, ${n.date}, ${n.category}, ${n.club_id}, ${n.player_id},
        ${n.headline}, ${n.summary}, ${n.source}
      )
      on conflict (id) do update set
        headline = excluded.headline,
        summary = excluded.summary
    `;
  }

  const [{ clubs: clubCount }] = await sql`select count(*)::int as clubs from public.clubs`;
  const [{ players: playerCount }] = await sql`select count(*)::int as players from public.players`;
  console.log(`Done. clubs=${clubCount} players=${playerCount} total value=${fmtEUR(meta.total_market_value_eur)}`);
} catch (error) {
  console.error("Ingest failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
