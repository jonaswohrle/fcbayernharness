#!/usr/bin/env node
// Scrape a deliberate, cached Transfermarkt Bundesliga snapshot.
//
// This script never runs during build/dev and never writes to Supabase. It makes
// sequential requests with a configurable delay and reuses cached HTML by default.

import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import {
  DEFAULT_DELAY_MS,
  DEFAULT_SEASON_ID,
  DEFAULT_USER_AGENT,
  TRANSFERMARKT_BASE,
  TransfermarktClient,
  parseArgs,
  parseCompetitionClubs,
  parsePlayerProfile,
  parseRumorsPage,
  parseSquadPage,
  squadUrlFromClub,
  toBool,
  toInt,
  writeJson,
} from "./lib/transfermarkt.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Usage:
  pnpm tm:scrape -- --out data/transfermarkt/bundesliga-2025-26.json

Options:
  --season-id 2025          Transfermarkt season_id (default: 2025)
  --competition-url URL     Competition page (default: Bundesliga L1 start page)
  --rumors-url URL          Rumors page (default: Bundesliga L1 rumors page)
  --out FILE                JSON snapshot output (default: data/transfermarkt/bundesliga-<season>.json)
  --cache-dir DIR           HTML cache (default: .cache/transfermarkt)
  --delay-ms 3000           Delay between network requests
  --refresh                 Re-fetch pages even when cached
  --offline                 Parse cached pages only
  --max-clubs N             Limit clubs for smoke tests
  --profiles                Fetch player profile pages for height/foot/contract details
  --max-profiles N          Limit profile pages; 0 means no limit when --profiles is set
  --rumors                  Fetch and parse rumors page
  --skip-robots-note        Suppress robots reminder
`);
  process.exit(0);
}

const seasonId = String(args["season-id"] ?? DEFAULT_SEASON_ID);
const competitionUrl =
  args["competition-url"] ?? `${TRANSFERMARKT_BASE}/bundesliga/startseite/wettbewerb/L1/saison_id/${seasonId}`;
const rumorsUrl = args["rumors-url"] ?? `${TRANSFERMARKT_BASE}/bundesliga/geruechte/wettbewerb/L1`;
const outFile = join(ROOT, String(args.out ?? `data/transfermarkt/bundesliga-${seasonId}.json`));
const cacheDir = join(ROOT, String(args["cache-dir"] ?? ".cache/transfermarkt"));
const delayMs = toInt(args["delay-ms"], DEFAULT_DELAY_MS);
const maxClubs = toInt(args["max-clubs"], 0);
const includeProfiles = toBool(args.profiles);
const maxProfiles = toInt(args["max-profiles"], 0);
const includeRumors = toBool(args.rumors);
const scrapedAt = new Date().toISOString();

if (!toBool(args["skip-robots-note"])) {
  console.log(
    "Transfermarkt robots.txt allows general User-agent:* access but disallows named AI crawlers; run this deliberately, keep a clear User-Agent, and avoid aggressive scraping.",
  );
}

const client = new TransfermarktClient({
  cacheDir,
  delayMs,
  refresh: toBool(args.refresh),
  offline: toBool(args.offline),
  userAgent: process.env.TRANSFERMARKT_USER_AGENT ?? DEFAULT_USER_AGENT,
});

const sourceUrls = [competitionUrl];
const competitionHtml = await client.fetchText(competitionUrl);
let clubs = parseCompetitionClubs(competitionHtml, competitionUrl);
if (maxClubs > 0) clubs = clubs.slice(0, maxClubs);

console.log(`Discovered ${clubs.length} Bundesliga clubs from ${competitionUrl}`);

const squadClubs = [];
let players = [];
let profileFetches = 0;
const profileLimit = includeProfiles && maxProfiles > 0 ? maxProfiles : Infinity;

for (const club of clubs) {
  const squadUrl = squadUrlFromClub(club, seasonId);
  sourceUrls.push(squadUrl);
  console.log(`Scraping squad: ${club.name} (${squadUrl})`);
  const squadHtml = await client.fetchText(squadUrl);
  const parsed = parseSquadPage(squadHtml, club, squadUrl, scrapedAt);
  squadClubs.push(parsed.club);
  const enriched = [];
  for (const player of parsed.players) {
    if (includeProfiles && profileFetches < profileLimit && player.transfermarkt_url) {
      sourceUrls.push(player.transfermarkt_url);
      const profileHtml = await client.fetchText(player.transfermarkt_url);
      enriched.push(parsePlayerProfile(profileHtml, player, player.transfermarkt_url));
      profileFetches++;
    } else {
      enriched.push(player);
    }
  }
  players = players.concat(enriched);
}

let rumors = [];
if (includeRumors) {
  console.log(`Scraping rumors: ${rumorsUrl}`);
  sourceUrls.push(rumorsUrl);
  const rumorHtml = await client.fetchText(rumorsUrl);
  rumors = parseRumorsPage(rumorHtml, rumorsUrl, scrapedAt);
}

const snapshot = {
  meta: {
    source: "transfermarkt",
    competition: "Bundesliga",
    competition_id: "L1",
    season_id: seasonId,
    season: seasonId === "2025" ? "2025/26" : seasonId,
    scraped_at: scrapedAt,
    user_agent: process.env.TRANSFERMARKT_USER_AGENT ?? DEFAULT_USER_AGENT,
    delay_ms: delayMs,
    cache_dir: cacheDir,
    counts: {
      clubs: squadClubs.length,
      players: players.length,
      rumors: rumors.length,
      profile_pages: profileFetches,
    },
    notes: [
      "HTML is cached by URL; rerun without --refresh to avoid re-requesting pages.",
      "Profile pages are optional because a full Bundesliga run means hundreds of additional requests.",
      "Stats such as appearances/goals are not scraped from Transfermarkt by this script.",
    ],
  },
  source_urls: [...new Set(sourceUrls)],
  clubs: squadClubs,
  players,
  rumors,
  news: [],
};

writeJson(outFile, snapshot);
console.log(`Wrote Transfermarkt snapshot: ${outFile}`);
console.log(
  `Done. clubs=${snapshot.meta.counts.clubs} players=${snapshot.meta.counts.players} rumors=${snapshot.meta.counts.rumors} profiles=${snapshot.meta.counts.profile_pages}`,
);
