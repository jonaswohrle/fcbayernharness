#!/usr/bin/env node
// Import a cached Transfermarkt snapshot into Supabase.
//
// Default behavior is additive/upsert-only. Use --prune-synthetic to remove old
// synthetic players/news/rumors for imported clubs after the Transfermarkt rows
// are staged and upserted.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { parseArgs, toBool } from "./lib/transfermarkt.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const args = parseArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Usage:
  pnpm tm:import -- --file data/transfermarkt/bundesliga-2025.json

Options:
  --file FILE          Transfermarkt JSON snapshot from tm:scrape
  --dry-run            Validate and print counts without writing
  --prune-synthetic    Delete synthetic rows for imported clubs after upsert
  --skip-migrations    Do not apply schema migrations before import
`);
  process.exit(0);
}

function loadEnv() {
  const envFile = join(ROOT, ".env.local");
  if (!existsSync(envFile)) return;
  const raw = readFileSync(envFile, "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}

function n(value) {
  return value === undefined ? null : value;
}

function num(value) {
  return Number.isFinite(value) ? value : null;
}

function sourceDate(snapshot) {
  return snapshot.meta?.scraped_at ?? new Date().toISOString();
}

const file = args.file ? join(ROOT, String(args.file)) : null;
if (!file) {
  console.error("Missing --file. Run `pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025.json` first.");
  process.exit(1);
}
if (!existsSync(file)) {
  console.error(`Snapshot not found: ${file}`);
  process.exit(1);
}

const snapshot = JSON.parse(readFileSync(file, "utf8"));
const clubs = Array.isArray(snapshot.clubs) ? snapshot.clubs : [];
const players = Array.isArray(snapshot.players) ? snapshot.players : [];
const rumors = Array.isArray(snapshot.rumors) ? snapshot.rumors : [];
const transfers = Array.isArray(snapshot.transfers) ? snapshot.transfers : [];
const news = Array.isArray(snapshot.news) ? snapshot.news : [];

const profilePages = snapshot.meta?.counts?.profile_pages ?? 0;
console.log(
  `Snapshot counts: clubs=${clubs.length} players=${players.length} rumors=${rumors.length} transfers=${transfers.length} news=${news.length} profiles=${profilePages}`,
);

if (toBool(args["dry-run"])) {
  console.log("Dry run complete. No database writes performed.");
  process.exit(0);
}

loadEnv();

const url =
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.DATABASE_URL ??
  process.env.SUPABASE_DB_URL ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL;

if (!url) {
  console.error("DATABASE_URL is not set. Point it at your Supabase Postgres connection string.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 30 });
const scrapedAt = sourceDate(snapshot);

async function applyMigrations() {
  const files = [
    "20260613000001_init.sql",
    "20260614000003_transfermarkt_source.sql",
    "20260614000004_transfers.sql",
  ];
  for (const name of files) {
    const text = readFileSync(join(ROOT, "supabase", "migrations", name), "utf8");
    await sql.unsafe(text);
  }
}

try {
  if (!toBool(args["skip-migrations"])) {
    console.log("Applying schema migrations...");
    await applyMigrations();
  }

  await sql.begin(async (tx) => {
    const [run] = await tx`
      insert into public.transfermarkt_import_runs (season, snapshot, stats, source_urls)
      values (
        ${n(snapshot.meta?.season)},
        ${tx.json(snapshot)},
        ${tx.json(snapshot.meta?.counts ?? {})},
        ${tx.json(snapshot.source_urls ?? [])}
      )
      returning id
    `;

    console.log(`Staged snapshot in transfermarkt_import_runs: ${run.id}`);

    for (const c of clubs) {
      await tx`
        insert into public.clubs (
          id, name, short_name, city, stadium, stadium_capacity, founded, nickname,
          primary_color, secondary_color, manager, season, squad_size,
          squad_market_value_eur, average_age, foreigners, captain,
          transfermarkt_club_id, transfermarkt_url, source_url, data_source,
          scraped_at, raw_transfermarkt
        ) values (
          ${c.id}, ${c.name}, ${c.short_name ?? c.name}, ${n(c.city)}, ${n(c.stadium)},
          ${num(c.stadium_capacity)}, ${num(c.founded)}, ${n(c.nickname)}, ${n(c.primary_color)},
          ${n(c.secondary_color)}, ${n(c.manager)}, ${n(c.season ?? snapshot.meta?.season)},
          ${num(c.squad_size)}, ${num(c.squad_market_value_eur)}, ${num(c.average_age)},
          ${num(c.foreigners)}, ${n(c.captain)}, ${n(c.transfermarkt_club_id)},
          ${n(c.transfermarkt_url)}, ${n(c.source_url)}, ${"transfermarkt"}, ${scrapedAt},
          ${tx.json(c.raw_transfermarkt ?? {})}
        )
        on conflict (id) do update set
          name = excluded.name,
          short_name = excluded.short_name,
          stadium = coalesce(excluded.stadium, public.clubs.stadium),
          season = excluded.season,
          squad_size = excluded.squad_size,
          squad_market_value_eur = excluded.squad_market_value_eur,
          average_age = excluded.average_age,
          foreigners = excluded.foreigners,
          captain = excluded.captain,
          transfermarkt_club_id = excluded.transfermarkt_club_id,
          transfermarkt_url = excluded.transfermarkt_url,
          source_url = excluded.source_url,
          data_source = excluded.data_source,
          scraped_at = excluded.scraped_at,
          raw_transfermarkt = excluded.raw_transfermarkt
      `;
    }

    for (const p of players) {
      await tx`
        insert into public.players (
          id, name, club_id, club_name, position, position_group, shirt_number,
          date_of_birth, age, nationality, nationality_name, height_cm, foot,
          market_value_eur, contract_until, joined_year, joined_from,
          is_captain, is_marquee, appearances, goals, assists, minutes,
          yellow_cards, red_cards, clean_sheets, goals_conceded,
          transfermarkt_player_id, transfermarkt_url, source_url, data_source,
          scraped_at, raw_transfermarkt
        ) values (
          ${p.id}, ${p.name}, ${p.club_id}, ${p.club_name}, ${n(p.position)}, ${n(p.position_group)},
          ${num(p.shirt_number)}, ${n(p.date_of_birth)}, ${num(p.age)}, ${n(p.nationality)},
          ${n(p.nationality_name)}, ${num(p.height_cm)}, ${n(p.foot)}, ${num(p.market_value_eur)},
          ${num(p.contract_until)}, ${num(p.joined_year)}, ${n(p.joined_from)}, ${Boolean(p.is_captain)},
          ${Boolean(p.is_marquee)}, ${num(p.appearances)}, ${num(p.goals)}, ${num(p.assists)},
          ${num(p.minutes)}, ${num(p.yellow_cards)}, ${num(p.red_cards)}, ${num(p.clean_sheets)},
          ${num(p.goals_conceded)}, ${n(p.transfermarkt_player_id)}, ${n(p.transfermarkt_url)},
          ${n(p.source_url)}, ${"transfermarkt"}, ${scrapedAt}, ${tx.json(p.raw_transfermarkt ?? {})}
        )
        on conflict (id) do update set
          name = excluded.name,
          club_id = excluded.club_id,
          club_name = excluded.club_name,
          position = excluded.position,
          position_group = excluded.position_group,
          shirt_number = excluded.shirt_number,
          date_of_birth = coalesce(excluded.date_of_birth, public.players.date_of_birth),
          age = coalesce(excluded.age, public.players.age),
          nationality = coalesce(excluded.nationality, public.players.nationality),
          nationality_name = coalesce(excluded.nationality_name, public.players.nationality_name),
          height_cm = coalesce(excluded.height_cm, public.players.height_cm),
          foot = coalesce(excluded.foot, public.players.foot),
          market_value_eur = excluded.market_value_eur,
          contract_until = coalesce(excluded.contract_until, public.players.contract_until),
          is_marquee = excluded.is_marquee,
          transfermarkt_player_id = excluded.transfermarkt_player_id,
          transfermarkt_url = excluded.transfermarkt_url,
          source_url = excluded.source_url,
          data_source = excluded.data_source,
          scraped_at = excluded.scraped_at,
          raw_transfermarkt = excluded.raw_transfermarkt
      `;
    }

    const playerIdByTmId = new Map(players.map((p) => [p.transfermarkt_player_id, p.id]));
    const clubIdByName = new Map(clubs.map((c) => [c.name, c.id]));

    for (const r of rumors) {
      const tmPlayerId = r.transfermarkt_url?.match(/\/spieler\/(\d+)/)?.[1] ?? null;
      const playerId = r.player_id ?? (tmPlayerId ? playerIdByTmId.get(tmPlayerId) : null) ?? null;
      const currentClubId = r.current_club_id ?? clubIdByName.get(r.current_club) ?? null;
      await tx`
        insert into public.transfer_rumors (
          id, player_id, player_name, current_club, current_club_id, linked_club,
          type, fee_estimate_eur, probability_pct, status, source, date, summary,
          transfermarkt_rumor_id, transfermarkt_url, linked_club_url, source_url,
          data_source, scraped_at, raw_transfermarkt
        ) values (
          ${r.id}, ${playerId}, ${r.player_name}, ${n(r.current_club)}, ${currentClubId},
          ${n(r.linked_club)}, ${n(r.type)}, ${num(r.fee_estimate_eur)}, ${num(r.probability_pct)},
          ${n(r.status)}, ${n(r.source)}, ${n(r.date)}, ${n(r.summary)}, ${n(r.transfermarkt_rumor_id)},
          ${n(r.transfermarkt_url)}, ${n(r.linked_club_url)}, ${n(r.source_url)}, ${"transfermarkt"},
          ${scrapedAt}, ${tx.json(r.raw_transfermarkt ?? {})}
        )
        on conflict (id) do update set
          player_id = excluded.player_id,
          player_name = excluded.player_name,
          current_club = excluded.current_club,
          current_club_id = excluded.current_club_id,
          linked_club = excluded.linked_club,
          fee_estimate_eur = excluded.fee_estimate_eur,
          probability_pct = excluded.probability_pct,
          status = excluded.status,
          source = excluded.source,
          date = excluded.date,
          summary = excluded.summary,
          transfermarkt_url = excluded.transfermarkt_url,
          linked_club_url = excluded.linked_club_url,
          source_url = excluded.source_url,
          data_source = excluded.data_source,
          scraped_at = excluded.scraped_at,
          raw_transfermarkt = excluded.raw_transfermarkt
      `;
    }

    for (const t of transfers) {
      const tmPlayerId = t.transfermarkt_player_id ?? t.player_url?.match(/\/spieler\/(\d+)/)?.[1] ?? null;
      const playerId = t.player_id ?? (tmPlayerId ? playerIdByTmId.get(tmPlayerId) : null) ?? null;
      await tx`
        insert into public.transfers (
          id, transfermarkt_transfer_id, transfermarkt_player_id, player_id, player_name,
          player_url, position, position_group, age, market_value_eur, direction,
          club_id, club_name, transfermarkt_club_id, counterparty_club_name,
          counterparty_club_id, counterparty_club_url, fee_eur, fee_text, is_loan,
          transfer_type, season, season_id, date, source_url, transfermarkt_url,
          data_source, scraped_at, raw_transfermarkt
        ) values (
          ${t.id}, ${n(t.transfermarkt_transfer_id)}, ${n(tmPlayerId)}, ${playerId}, ${t.player_name},
          ${n(t.player_url)}, ${n(t.position)}, ${n(t.position_group)}, ${num(t.age)},
          ${num(t.market_value_eur)}, ${n(t.direction)}, ${n(t.club_id)}, ${n(t.club_name)},
          ${n(t.transfermarkt_club_id)}, ${n(t.counterparty_club_name)}, ${n(t.counterparty_club_id)},
          ${n(t.counterparty_club_url)}, ${num(t.fee_eur)}, ${n(t.fee_text)}, ${Boolean(t.is_loan)},
          ${n(t.transfer_type)}, ${n(t.season)}, ${n(t.season_id)}, ${n(t.date)}, ${n(t.source_url)},
          ${n(t.player_url)}, ${"transfermarkt"}, ${scrapedAt}, ${tx.json(t.raw_transfermarkt ?? {})}
        )
        on conflict (id) do update set
          transfermarkt_transfer_id = excluded.transfermarkt_transfer_id,
          transfermarkt_player_id = excluded.transfermarkt_player_id,
          player_id = coalesce(excluded.player_id, public.transfers.player_id),
          player_name = excluded.player_name,
          player_url = excluded.player_url,
          position = excluded.position,
          position_group = excluded.position_group,
          age = excluded.age,
          market_value_eur = excluded.market_value_eur,
          direction = excluded.direction,
          club_id = excluded.club_id,
          club_name = excluded.club_name,
          transfermarkt_club_id = excluded.transfermarkt_club_id,
          counterparty_club_name = excluded.counterparty_club_name,
          counterparty_club_id = excluded.counterparty_club_id,
          counterparty_club_url = excluded.counterparty_club_url,
          fee_eur = excluded.fee_eur,
          fee_text = excluded.fee_text,
          is_loan = excluded.is_loan,
          transfer_type = excluded.transfer_type,
          season = excluded.season,
          season_id = excluded.season_id,
          date = excluded.date,
          source_url = excluded.source_url,
          transfermarkt_url = excluded.transfermarkt_url,
          data_source = excluded.data_source,
          scraped_at = excluded.scraped_at,
          raw_transfermarkt = excluded.raw_transfermarkt
      `;
    }

    for (const item of news) {
      await tx`
        insert into public.news (
          id, date, category, club_id, player_id, headline, summary, source,
          source_url, data_source, scraped_at, raw_transfermarkt
        ) values (
          ${item.id}, ${n(item.date)}, ${n(item.category)}, ${n(item.club_id)},
          ${n(item.player_id)}, ${item.headline}, ${n(item.summary)}, ${n(item.source)},
          ${n(item.source_url)}, ${"transfermarkt"}, ${scrapedAt}, ${tx.json(item.raw_transfermarkt ?? {})}
        )
        on conflict (id) do update set
          headline = excluded.headline,
          summary = excluded.summary,
          source_url = excluded.source_url,
          data_source = excluded.data_source,
          scraped_at = excluded.scraped_at,
          raw_transfermarkt = excluded.raw_transfermarkt
      `;
    }

    if (toBool(args["prune-synthetic"])) {
      const importedClubIds = clubs.map((c) => c.id);
      console.log(`Pruning synthetic rows for ${importedClubIds.length} imported clubs...`);
      await tx`
        delete from public.news
        where club_id = any(${importedClubIds})
          and coalesce(data_source, 'synthetic') <> 'transfermarkt'
      `;
      // Unlink editorial rows that reference synthetic rumors we're about to
      // prune, so the delete can't violate the transfer_rumors foreign keys
      // (article_drafts.source_rumor_id / editorial_workflows.rumor_id). The
      // drafts/workflows themselves are preserved — only the source link drops.
      await tx`
        update public.article_drafts set source_rumor_id = null
        where source_rumor_id in (
          select id from public.transfer_rumors
          where current_club_id = any(${importedClubIds})
            and coalesce(data_source, 'synthetic') <> 'transfermarkt'
            and drafted_at is null
        )
      `;
      await tx`
        update public.editorial_workflows set rumor_id = null
        where rumor_id in (
          select id from public.transfer_rumors
          where current_club_id = any(${importedClubIds})
            and coalesce(data_source, 'synthetic') <> 'transfermarkt'
            and drafted_at is null
        )
      `;
      await tx`
        delete from public.transfer_rumors
        where current_club_id = any(${importedClubIds})
          and coalesce(data_source, 'synthetic') <> 'transfermarkt'
          and drafted_at is null
      `;
      await tx`
        delete from public.players
        where club_id = any(${importedClubIds})
          and coalesce(data_source, 'synthetic') <> 'transfermarkt'
      `;
      // Transfers are Transfermarkt-only. Prune stale rows for imported clubs
      // (records that vanished from Transfermarkt since a previous import).
      await tx`
        delete from public.transfers
        where club_id = any(${importedClubIds})
          and (data_source is distinct from 'transfermarkt' or scraped_at < ${scrapedAt})
      `;
    }
  });

  const [counts] = await sql`
    select
      (select count(*)::int from public.clubs where data_source='transfermarkt') as clubs,
      (select count(*)::int from public.players where data_source='transfermarkt') as players,
      (select count(*)::int from public.transfer_rumors where data_source='transfermarkt') as rumors,
      (select count(*)::int from public.transfers where data_source='transfermarkt') as transfers
  `;
  console.log(
    `Import complete. Transfermarkt rows now in DB: clubs=${counts.clubs} players=${counts.players} rumors=${counts.rumors} transfers=${counts.transfers}`,
  );
} catch (error) {
  console.error("Transfermarkt import failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
