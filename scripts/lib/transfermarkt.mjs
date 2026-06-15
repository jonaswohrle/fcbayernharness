/**
 * Shared Transfermarkt scraping/parsing toolkit used by the `tm:scrape`
 * pipeline (`scripts/transfermarkt-scrape.mjs`) and consumed downstream by the
 * importer. It owns three concerns:
 *
 *  - a polite, on-disk-cached HTTP client ({@link TransfermarktClient}) that
 *    rate-limits requests and lets repeated runs work fully offline from cache;
 *  - small, defensive parsers for Transfermarkt's money/date/height/position
 *    text formats (the site mixes locales, units and "-" placeholders); and
 *  - cheerio-based extractors for squad, profile, rumor and transfer pages.
 *
 * The page extractors lean on a header-aware column map ({@link headerIndexMap}
 * / {@link findHeaderIndex}) rather than fixed cell positions, because
 * Transfermarkt reorders and renames columns between page variants and locales.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import * as cheerio from "cheerio";

export const TRANSFERMARKT_BASE = "https://www.transfermarkt.com";
export const DEFAULT_SEASON_ID = "2025";
export const DEFAULT_DELAY_MS = 3_000;
export const DEFAULT_USER_AGENT =
  "football0/0.0.0 Transfermarkt data importer (deliberate local run; contact: https://football0.vercel.app)";

const COUNTRY_CODES = new Map([
  ["Afghanistan", "AF"],
  ["Albania", "AL"],
  ["Algeria", "DZ"],
  ["Argentina", "AR"],
  ["Armenia", "AM"],
  ["Australia", "AU"],
  ["Austria", "AT"],
  ["Belgium", "BE"],
  ["Bosnia-Herzegovina", "BA"],
  ["Brazil", "BR"],
  ["Burkina Faso", "BF"],
  ["Cameroon", "CM"],
  ["Canada", "CA"],
  ["Colombia", "CO"],
  ["Cote d'Ivoire", "CI"],
  ["Croatia", "HR"],
  ["Czech Republic", "CZ"],
  ["Denmark", "DK"],
  ["Ecuador", "EC"],
  ["England", "EN"],
  ["Finland", "FI"],
  ["France", "FR"],
  ["Gambia", "GM"],
  ["Georgia", "GE"],
  ["Germany", "DE"],
  ["Ghana", "GH"],
  ["Greece", "GR"],
  ["Guinea", "GN"],
  ["Hungary", "HU"],
  ["Italy", "IT"],
  ["Japan", "JP"],
  ["Kosovo", "XK"],
  ["Mali", "ML"],
  ["Morocco", "MA"],
  ["Netherlands", "NL"],
  ["Nigeria", "NG"],
  ["Norway", "NO"],
  ["Poland", "PL"],
  ["Portugal", "PT"],
  ["Senegal", "SN"],
  ["Serbia", "RS"],
  ["Slovenia", "SI"],
  ["South Korea", "KR"],
  ["Spain", "ES"],
  ["Sweden", "SE"],
  ["Switzerland", "CH"],
  ["Tunisia", "TN"],
  ["Turkey", "TR"],
  ["Ukraine", "UA"],
  ["United States", "US"],
]);

export function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (!raw.startsWith("--")) continue;
    const [key, inline] = raw.slice(2).split("=", 2);
    if (inline !== undefined) {
      args[key] = inline;
      continue;
    }
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

export function toBool(value, fallback = false) {
  if (value === undefined) return fallback;
  if (value === true) return true;
  return ["1", "true", "yes", "y", "on"].includes(String(value).toLowerCase());
}

export function toInt(value, fallback) {
  if (value === undefined || value === true || value === "") return fallback;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function absUrl(value) {
  if (!value) return null;
  try {
    return new URL(value, TRANSFERMARKT_BASE).toString();
  } catch {
    return null;
  }
}

export function normalizeText(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slug(value) {
  return normalizeText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function playerIdFromUrl(url) {
  return String(url ?? "").match(/\/spieler\/(\d+)/)?.[1] ?? null;
}

export function clubIdFromUrl(url) {
  return String(url ?? "").match(/\/verein\/(\d+)/)?.[1] ?? null;
}

export function firstUrlSegment(url) {
  const path = new URL(absUrl(url) ?? TRANSFERMARKT_BASE).pathname;
  return path.split("/").filter(Boolean)[0] ?? null;
}

export function squadUrlFromClub(club, seasonId = DEFAULT_SEASON_ID) {
  const segment = firstUrlSegment(club.url) ?? slug(club.name);
  return `${TRANSFERMARKT_BASE}/${segment}/kader/verein/${club.transfermarkt_club_id}/saison_id/${seasonId}/plus/1`;
}

/**
 * Parse a Transfermarkt money string ("€30.00m", "£900k", "-") into whole euros.
 * Pounds are coerced to the euro glyph so the same regex handles both; returns
 * null for empty/"-"/"not available" cells. The k/m/bn suffix sets the
 * multiplier, so "1.5m" => 1_500_000.
 */
export function parseMoney(text) {
  const t = normalizeText(text)
    .replace(/£/g, "€")
    .replace(/,/g, "");
  if (!t || t === "-" || /not available/i.test(t)) return null;
  const match = t.match(/€\s*([0-9]+(?:\.[0-9]+)?)\s*([mkbn])?/i);
  if (!match) return null;
  const amount = Number.parseFloat(match[1]);
  if (!Number.isFinite(amount)) return null;
  const unit = match[2]?.toLowerCase();
  const multiplier = unit === "bn" || unit === "b" ? 1_000_000_000 : unit === "m" ? 1_000_000 : unit === "k" ? 1_000 : 1;
  return Math.round(amount * multiplier);
}

export function parseHeightCm(text) {
  const match = normalizeText(text).match(/([0-9]+(?:[,.][0-9]+)?)\s*m/i);
  if (!match) return null;
  return Math.round(Number.parseFloat(match[1].replace(",", ".")) * 100);
}

export function parseYear(text) {
  const match = normalizeText(text).match(/\b(20[0-9]{2}|19[0-9]{2})\b/);
  return match ? Number.parseInt(match[1], 10) : null;
}

export function parseDateAndAge(text) {
  const t = normalizeText(text);
  const age = t.match(/\((\d{1,2})\)/)?.[1];
  const datePart = t.replace(/\(\d{1,2}\)/, "").trim();
  const date = parseTransfermarktDate(datePart);
  return {
    date_of_birth: date,
    age: age ? Number.parseInt(age, 10) : null,
  };
}

export function parseTransfermarktDate(text) {
  const t = normalizeText(text);
  if (!t || t === "-") return null;
  const slash = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const day = slash[1].padStart(2, "0");
    const month = slash[2].padStart(2, "0");
    return `${slash[3]}-${month}-${day}`;
  }
  const parsed = new Date(t);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function positionGroup(position) {
  const p = normalizeText(position).toLowerCase();
  if (!p) return null;
  if (p.includes("goalkeeper")) return "Goalkeeper";
  if (p.includes("back") || p.includes("defender")) return "Defender";
  if (p.includes("midfield")) return "Midfield";
  if (p.includes("winger") || p.includes("forward") || p.includes("striker")) return "Attack";
  return "Midfield";
}

export function nationalityCode(name) {
  return COUNTRY_CODES.get(normalizeText(name)) ?? null;
}

export function cachePathFor(cacheDir, url) {
  const hash = createHash("sha256").update(url).digest("hex").slice(0, 24);
  return join(cacheDir, `${hash}.html`);
}

export function metadataPathFor(cacheDir, url) {
  const hash = createHash("sha256").update(url).digest("hex").slice(0, 24);
  return join(cacheDir, `${hash}.json`);
}

/**
 * Polite, cache-first HTTP client for Transfermarkt. Every fetched page is
 * written to `cacheDir` keyed by a hash of its URL, so re-runs serve from disk
 * (and `offline: true` runs entirely from cache). Live requests are spaced by
 * `delayMs` to stay courteous to the source; `refresh: true` bypasses the cache.
 */
export class TransfermarktClient {
  constructor({
    cacheDir,
    delayMs = DEFAULT_DELAY_MS,
    userAgent = DEFAULT_USER_AGENT,
    refresh = false,
    offline = false,
  }) {
    this.cacheDir = cacheDir;
    this.delayMs = delayMs;
    this.userAgent = userAgent;
    this.refresh = refresh;
    this.offline = offline;
    this.lastRequestAt = 0;
    mkdirSync(cacheDir, { recursive: true });
  }

  async fetchText(url) {
    const normalizedUrl = absUrl(url);
    if (!normalizedUrl) throw new Error(`Invalid URL: ${url}`);
    const cacheFile = cachePathFor(this.cacheDir, normalizedUrl);
    const metaFile = metadataPathFor(this.cacheDir, normalizedUrl);
    if (!this.refresh && existsSync(cacheFile)) {
      return readFileSync(cacheFile, "utf8");
    }
    if (this.offline) {
      throw new Error(`Cache miss in offline mode: ${normalizedUrl}`);
    }
    await this.#wait();
    const res = await fetch(normalizedUrl, {
      headers: {
        "user-agent": this.userAgent,
        "accept-language": "en-US,en;q=0.9",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      throw new Error(`Transfermarkt request failed ${res.status} for ${normalizedUrl}`);
    }
    const text = await res.text();
    writeFileSync(cacheFile, text);
    writeFileSync(
      metaFile,
      `${JSON.stringify({ url: normalizedUrl, fetched_at: new Date().toISOString(), status: res.status }, null, 2)}\n`,
    );
    return text;
  }

  async #wait() {
    const elapsed = Date.now() - this.lastRequestAt;
    const waitFor = this.lastRequestAt === 0 ? 0 : Math.max(0, this.delayMs - elapsed);
    if (waitFor > 0) await sleep(waitFor);
    this.lastRequestAt = Date.now();
  }
}

export function parseCompetitionClubs(html, sourceUrl) {
  const $ = cheerio.load(html);
  const clubs = [];
  const seen = new Set();
  $("table.items tbody tr").each((_, row) => {
    const anchors = $(row)
      .find("a[href*='/startseite/verein/'], a[href*='/kader/verein/']")
      .toArray();
    const anchor = anchors.find((a) => clubIdFromUrl($(a).attr("href")));
    if (!anchor) return;
    const href = $(anchor).attr("href");
    const transfermarkt_club_id = clubIdFromUrl(href);
    if (!transfermarkt_club_id || seen.has(transfermarkt_club_id)) return;
    seen.add(transfermarkt_club_id);
    const name =
      normalizeText($(anchor).attr("title")) ||
      normalizeText($(anchor).text()) ||
      normalizeText($(row).find("td.hauptlink a").first().text());
    const cells = $(row).find("td").toArray().map((td) => normalizeText($(td).text()));
    clubs.push({
      id: slug(name),
      name,
      short_name: name,
      transfermarkt_club_id,
      transfermarkt_url: absUrl(href),
      source_url: sourceUrl,
      raw: { cells },
    });
  });
  return clubs;
}

/**
 * Extract a club's squad and aggregate header stats from its `/kader` page.
 * Per-player fields are read defensively: shirt number, position, DOB/age,
 * market value and contract year are located by content heuristics (e.g. the
 * cell containing "€", or "(NN)" age in a date cell) because the table layout
 * varies. Club-level aggregates prefer the page's own header numbers and fall
 * back to summing/averaging the parsed players when those are missing.
 */
export function parseSquadPage(html, club, sourceUrl, scrapedAt) {
  const $ = cheerio.load(html);
  const headerName = normalizeText($("h1").first().text());
  const clubName = headerName || club.name;
  const detailsText = normalizeText($(".data-header__details").text());
  const stadium =
    detailsText
      .match(/Stadium:\s*(.+?)(?:\s+Current transfer record:|\s+€|$)/i)?.[1]
      ?.replace(/\s+[0-9.]+ Seats$/i, "")
      .trim() ?? null;
  const squadSizeText = detailsText.match(/Squad size:\s*(\d+)/i)?.[1] ?? null;
  const averageAgeText = detailsText.match(/Average age:\s*([0-9.]+)/i)?.[1] ?? null;
  const foreignersText = detailsText.match(/Foreigners:\s*(\d+)/i)?.[1] ?? null;
  const totalValue = parseMoney($(".data-header__box--small").text()) ?? parseMoney($("body").text().match(/Total market value\s*([^#\n]+)/i)?.[1]);
  const players = [];

  $("table.items tbody tr.odd, table.items tbody tr.even").each((_, row) => {
    const $row = $(row);
    const playerLink = $row.find("a[href*='/profil/spieler/']").first();
    const href = playerLink.attr("href");
    const transfermarkt_player_id = playerIdFromUrl(href);
    const name = normalizeText(playerLink.attr("title")) || normalizeText(playerLink.text());
    if (!transfermarkt_player_id || !name) return;

    const shirtText = normalizeText($row.find(".rn_nummer").first().text()) || normalizeText($row.find("td").first().text());
    const shirt_number = Number.parseInt(shirtText.replace(/[^\d]/g, ""), 10);
    const nestedRows = $row.find("table.inline-table tr").toArray();
    const position = normalizeText($(nestedRows[1]).text()) || null;
    const nationalityNames = $row
      .find("img.flaggenrahmen")
      .toArray()
      .map((img) => normalizeText($(img).attr("title") || $(img).attr("alt")))
      .filter(Boolean);
    const cells = $row.find("td").toArray().map((td) => normalizeText($(td).text()));
    const dobCell = cells.find((cell) => /\([0-9]{1,2}\)/.test(cell) && /[A-Za-z]{3}/.test(cell)) ?? "";
    const { date_of_birth, age } = parseDateAndAge(dobCell);
    const marketValueCell =
      normalizeText($row.find("td.rechts.hauptlink").last().text()) ||
      cells.find((cell) => /€/.test(cell)) ||
      "";
    const contractCell = cells.find((cell) => /20[0-9]{2}/.test(cell) && !/\([0-9]{1,2}\)/.test(cell)) ?? "";
    const market_value_eur = parseMoney(marketValueCell);
    const contract_until = parseYear(contractCell);
    const playerUrl = absUrl(href);

    players.push({
      id: `${club.id}__${slug(name)}`,
      name,
      club_id: club.id,
      club_name: clubName,
      position,
      position_group: positionGroup(position),
      shirt_number: Number.isFinite(shirt_number) ? shirt_number : null,
      date_of_birth,
      age,
      nationality: nationalityCode(nationalityNames[0]) ?? null,
      nationality_name: nationalityNames[0] ?? null,
      market_value_eur,
      contract_until,
      is_marquee: market_value_eur != null ? market_value_eur >= 30_000_000 : false,
      transfermarkt_player_id,
      transfermarkt_url: playerUrl,
      source_url: sourceUrl,
      scraped_at: scrapedAt,
      raw_transfermarkt: { cells, nationality_names: nationalityNames },
    });
  });

  const values = players.map((p) => p.market_value_eur).filter((v) => Number.isFinite(v));
  const ages = players.map((p) => p.age).filter((v) => Number.isFinite(v));
  const foreigners = players.filter((p) => p.nationality && p.nationality !== "DE").length;
  const captain = players.find((p) => /\(c\)|captain/i.test(JSON.stringify(p.raw_transfermarkt)))?.name ?? null;
  const clubRow = {
    ...club,
    name: clubName,
    short_name: club.short_name || clubName,
    stadium,
    season: "2025/26",
    squad_size: Number.parseInt(squadSizeText ?? "", 10) || players.length || null,
    squad_market_value_eur: totalValue ?? values.reduce((sum, v) => sum + v, 0),
    average_age:
      Number.parseFloat(averageAgeText ?? "") ||
      (ages.length ? Math.round((ages.reduce((sum, v) => sum + v, 0) / ages.length) * 10) / 10 : null),
    foreigners: Number.parseInt(foreignersText ?? "", 10) || foreigners || null,
    captain,
    transfermarkt_url: club.transfermarkt_url,
    source_url: sourceUrl,
    scraped_at: scrapedAt,
    raw_transfermarkt: { data_header: detailsText },
  };

  return { club: clubRow, players };
}

export function parsePlayerProfile(html, player, sourceUrl) {
  const $ = cheerio.load(html);
  const fields = {};
  $(".info-table__content--regular").each((_, labelEl) => {
    const label = normalizeText($(labelEl).text()).replace(/:$/, "");
    const valueEl = $(labelEl).next(".info-table__content--bold");
    const value = normalizeText(valueEl.text());
    if (label && value) fields[label] = value;
  });
  const citizenship = fields.Citizenship?.split(/\s{2,}|,/).map(normalizeText).filter(Boolean)[0] ?? player.nationality_name;
  const dob = parseDateAndAge(fields["Date of birth/Age"] ?? "");
  return {
    ...player,
    date_of_birth: dob.date_of_birth ?? player.date_of_birth,
    age: dob.age ?? player.age,
    nationality: nationalityCode(citizenship) ?? player.nationality,
    nationality_name: citizenship ?? player.nationality_name,
    height_cm: parseHeightCm(fields.Height) ?? player.height_cm ?? null,
    foot: fields.Foot ?? player.foot ?? null,
    position: fields.Position ?? player.position,
    position_group: positionGroup(fields.Position ?? player.position),
    contract_until: parseYear(fields["Contract expires"]) ?? player.contract_until,
    source_url: sourceUrl,
    raw_transfermarkt: {
      ...player.raw_transfermarkt,
      profile_fields: fields,
    },
  };
}

// Build a header-name -> column-index map for a Transfermarkt items table.
function headerIndexMap($, table) {
  const map = {};
  $(table)
    .find("thead th")
    .each((i, th) => {
      const label = normalizeText($(th).text()).toLowerCase();
      if (label && !(label in map)) map[label] = i;
    });
  return map;
}

function findHeaderIndex(map, ...candidates) {
  for (const candidate of candidates) {
    const key = candidate.toLowerCase();
    if (key in map) return map[key];
    // allow partial header matches ("most recent source from" vs "most recent source")
    const partial = Object.keys(map).find((h) => h.includes(key));
    if (partial) return map[partial];
  }
  return -1;
}

function clubFromCell($, cell) {
  if (!cell || cell.length === 0) return { name: null, id: null, url: null };
  const anchor = $(cell)
    .find("a[href*='/startseite/verein/'], a[href*='/kader/verein/'], a[href*='/verein/']")
    .toArray()
    .find((a) => clubIdFromUrl($(a).attr("href")));
  if (!anchor) return { name: null, id: null, url: null };
  const href = $(anchor).attr("href");
  return {
    name: normalizeText($(anchor).attr("title")) || normalizeText($(anchor).text()) || null,
    id: clubIdFromUrl(href),
    url: absUrl(href),
  };
}

function rumorStatusFromProbability(probability_pct) {
  if (!Number.isFinite(probability_pct)) return "reported";
  if (probability_pct >= 70) return "advanced";
  if (probability_pct >= 40) return "concrete";
  return "speculative";
}

// Parse a single Transfermarkt rumor table. Handles both the league rumors page
// (separate "Club" + "Interested club" columns) and per-club rumor pages
// (single "Club" column where the page club is the implied other side).
function parseRumorTable($, table, { sourceUrl, scrapedAt, contextClub = null }) {
  const map = headerIndexMap($, table);
  // The league page also renders a standings widget as a second items table.
  if (findHeaderIndex(map, "player") === -1) return [];
  const ageIdx = findHeaderIndex(map, "age");
  const clubIdx = findHeaderIndex(map, "club");
  const interestedIdx = findHeaderIndex(map, "interested club", "interested");
  const marketIdx = findHeaderIndex(map, "market value");
  const sourceIdx = findHeaderIndex(map, "most recent source", "source");
  const assessmentIdx = findHeaderIndex(map, "assessment");
  const rumors = [];

  $(table)
    .find("> tbody > tr")
    .each((_, row) => {
      const $row = $(row);
      const playerLink = $row.find("a[href*='/profil/spieler/']").first();
      const playerHref = playerLink.attr("href");
      const transfermarkt_player_id = playerIdFromUrl(playerHref);
      const player_name = normalizeText(playerLink.attr("title")) || normalizeText(playerLink.text());
      if (!transfermarkt_player_id || !player_name) return;
      const tds = $row.find("> td");
      const cells = tds.toArray().map((td) => normalizeText($(td).text()));

      const clubCell = clubIdx >= 0 ? tds.eq(clubIdx) : null;
      const interestedCell = interestedIdx >= 0 ? tds.eq(interestedIdx) : null;
      const listedClub = clubFromCell($, clubCell);
      const interestedClub = interestedCell ? clubFromCell($, interestedCell) : { name: null, id: null, url: null };

      // League page: listedClub = current, interestedClub = linked.
      // Per-club page: listedClub = current, contextClub = linked side.
      const currentClub = listedClub;
      const linkedClub = interestedIdx >= 0
        ? interestedClub
        : contextClub
          ? { name: contextClub.name, id: contextClub.transfermarkt_club_id ?? null, url: contextClub.transfermarkt_url ?? null }
          : { name: null, id: null, url: null };

      const ageText = ageIdx >= 0 ? cells[ageIdx] : "";
      const age = Number.parseInt(String(ageText).replace(/[^\d]/g, ""), 10);
      const market_value_eur = marketIdx >= 0 ? parseMoney(cells[marketIdx]) : null;

      const sourceCell = sourceIdx >= 0 ? tds.eq(sourceIdx) : null;
      const sourceAnchor = sourceCell ? sourceCell.find("a[href]").first() : null;
      const reporter_url = sourceAnchor && sourceAnchor.length ? absUrl(sourceAnchor.attr("href")) : null;
      const sourceImg = sourceCell ? sourceCell.find("img[title], img[alt]").first() : null;
      let reporter =
        sourceImg && sourceImg.length ? normalizeText(sourceImg.attr("title") || sourceImg.attr("alt")) : null;
      if (!reporter && reporter_url) {
        try {
          reporter = new URL(reporter_url).hostname.replace(/^www\./, "");
        } catch {
          reporter = null;
        }
      }
      const sourceText = sourceCell ? normalizeText(sourceCell.text()) : "";
      const dateMatch = (sourceText.match(/\d{1,2}\/\d{1,2}\/\d{4}/) ?? cells.map((c) => c.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0]).find(Boolean)) ?? null;
      const date = dateMatch ? parseTransfermarktDate(Array.isArray(dateMatch) ? dateMatch[0] : dateMatch) : scrapedAt.slice(0, 10);

      const assessmentText = assessmentIdx >= 0 ? cells[assessmentIdx] : cells.find((c) => /%/.test(c)) ?? "";
      const probability_pct = Number.parseInt(String(assessmentText).replace(/[^\d]/g, ""), 10);
      const fee_estimate_eur = market_value_eur ?? parseMoney(cells.find((cell) => /€/.test(cell)) ?? "");

      // Direction relative to the Bundesliga: only meaningful on per-club pages.
      const direction = contextClub ? "linked" : null;
      const linkedSlug = slug(linkedClub.name ?? "unknown");
      const id = `tm-rumor-${transfermarkt_player_id}-${linkedSlug}`;

      rumors.push({
        id,
        player_id: null,
        player_name,
        age: Number.isFinite(age) ? age : null,
        current_club: currentClub.name ?? null,
        current_club_id: null,
        current_club_url: currentClub.url ?? null,
        linked_club: linkedClub.name ?? null,
        linked_club_id: linkedClub.id ?? null,
        direction,
        type: "transfer",
        market_value_eur,
        fee_estimate_eur,
        probability_pct: Number.isFinite(probability_pct) ? probability_pct : null,
        status: rumorStatusFromProbability(probability_pct),
        source: reporter ? `Transfermarkt rumors (${reporter})` : "Transfermarkt rumors",
        reporter: reporter ?? null,
        reporter_url,
        date,
        summary: `${player_name}${linkedClub.name ? ` has been linked with ${linkedClub.name}` : " appears in Transfermarkt rumor listings"}.`,
        source_url: sourceUrl,
        scraped_at: scrapedAt,
        transfermarkt_rumor_id: id,
        transfermarkt_url: absUrl(playerHref),
        linked_club_url: linkedClub.url ?? null,
        raw_transfermarkt: {
          cells,
          current_club: currentClub,
          linked_club: linkedClub,
          reporter,
          reporter_url,
          probability_text: assessmentText,
        },
      });
    });
  return rumors;
}

export function parseRumorsPage(html, sourceUrl, scrapedAt, options = {}) {
  const $ = cheerio.load(html);
  const rumors = [];
  $("table.items").each((_, table) => {
    rumors.push(...parseRumorTable($, table, { sourceUrl, scrapedAt, contextClub: options.contextClub ?? null }));
  });
  return rumors;
}

// Stable de-dup key: player + linked club + direction.
export function rumorKey(rumor) {
  return [
    rumor.transfermarkt_url?.match(/\/spieler\/(\d+)/)?.[1] ?? rumor.player_name,
    slug(rumor.linked_club ?? "unknown"),
    rumor.direction ?? "",
  ].join("__");
}

// Build the rumors URL for a given 1-based page. Page 1 returns the base URL.
export function rumorsPageUrl(baseUrl, page) {
  if (!page || page <= 1) return baseUrl;
  const trimmed = baseUrl.replace(/\/$/, "");
  return `${trimmed}/page/${page}`;
}

// Per-club rumors page, e.g. /fc-bayern-munchen/geruechte/verein/27 (optionally /page/N).
export function clubRumorsUrl(club, page) {
  const segment = firstUrlSegment(club.transfermarkt_url ?? club.url) ?? slug(club.name);
  const base = `${TRANSFERMARKT_BASE}/${segment}/geruechte/verein/${club.transfermarkt_club_id}`;
  return rumorsPageUrl(base, page);
}

// Club transfers page (arrivals + departures). The /plus/1 view adds a market value column.
export function transfersUrlFromClub(club, seasonId = DEFAULT_SEASON_ID) {
  const segment = firstUrlSegment(club.transfermarkt_url ?? club.url) ?? slug(club.name);
  return `${TRANSFERMARKT_BASE}/${segment}/transfers/verein/${club.transfermarkt_club_id}/saison_id/${seasonId}/plus/1`;
}

function transferTypeFromFee(feeText) {
  const t = normalizeText(feeText).toLowerCase();
  if (!t || t === "-" || t === "?") return { transfer_type: "unknown", is_loan: false, fee_eur: null };
  if (t.startsWith("loan fee")) return { transfer_type: "loan", is_loan: true, fee_eur: parseMoney(feeText) };
  if (t.includes("end of loan")) return { transfer_type: "end_of_loan", is_loan: true, fee_eur: null };
  if (t.includes("loan")) return { transfer_type: "loan", is_loan: true, fee_eur: parseMoney(feeText) };
  if (t.includes("free")) return { transfer_type: "free", is_loan: false, fee_eur: 0 };
  if (t.includes("draft")) return { transfer_type: "draft", is_loan: false, fee_eur: null };
  const fee = parseMoney(feeText);
  if (fee != null) return { transfer_type: "permanent", is_loan: false, fee_eur: fee };
  return { transfer_type: "unknown", is_loan: false, fee_eur: null };
}

// Parse the arrivals + departures tables on a club transfers page.
export function parseTransfersPage(html, club, seasonId, season, sourceUrl, scrapedAt) {
  const $ = cheerio.load(html);
  const transfers = [];

  $("table.items").each((_, table) => {
    const map = headerIndexMap($, table);
    if (findHeaderIndex(map, "player") === -1) return;
    const leftIdx = findHeaderIndex(map, "left");
    const joinedIdx = findHeaderIndex(map, "joined");
    // "Left" => arrivals (player left the counterparty to join this club) => direction in.
    // "Joined" => departures (player joined the counterparty) => direction out.
    const direction = leftIdx >= 0 ? "in" : joinedIdx >= 0 ? "out" : null;
    if (!direction) return;
    const counterpartyIdx = direction === "in" ? leftIdx : joinedIdx;
    const ageIdx = findHeaderIndex(map, "age");
    const marketIdx = findHeaderIndex(map, "market value");
    const feeIdx = findHeaderIndex(map, "fee");

    $(table)
      .find("> tbody > tr")
      .each((_unused, row) => {
        const $row = $(row);
        const playerLink = $row.find("a[href*='/profil/spieler/']").first();
        const playerHref = playerLink.attr("href");
        const transfermarkt_player_id = playerIdFromUrl(playerHref);
        const player_name = normalizeText(playerLink.attr("title")) || normalizeText(playerLink.text());
        if (!transfermarkt_player_id || !player_name) return;
        const tds = $row.find("> td");
        const cells = tds.toArray().map((td) => normalizeText($(td).text()));

        const nestedRows = $row.find("table.inline-table tr").toArray();
        const position = normalizeText($(nestedRows[1]).text()) || null;

        const counterparty = clubFromCell($, counterpartyIdx >= 0 ? tds.eq(counterpartyIdx) : null);
        const ageText = ageIdx >= 0 ? cells[ageIdx] : "";
        const age = Number.parseInt(String(ageText).replace(/[^\d]/g, ""), 10);
        const market_value_eur = marketIdx >= 0 ? parseMoney(cells[marketIdx]) : null;

        const feeCell = feeIdx >= 0 ? tds.eq(feeIdx) : tds.last();
        const feeText = normalizeText(feeCell.text());
        const { transfer_type, is_loan, fee_eur } = transferTypeFromFee(feeText);
        const dateInFee = feeText.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0] ?? null;
        const date = dateInFee ? parseTransfermarktDate(dateInFee) : null;

        const nationalityNames = $row
          .find("img.flaggenrahmen")
          .toArray()
          .map((img) => normalizeText($(img).attr("title") || $(img).attr("alt")))
          .filter(Boolean);

        const transferId =
          $row.find("a[href*='/transfer_id/']").attr("href")?.match(/transfer_id\/(\d+)/)?.[1] ?? null;
        const id = `tm-transfer-${club.transfermarkt_club_id}-${direction}-${transfermarkt_player_id}-${
          transferId ?? counterparty.id ?? slug(counterparty.name ?? "unknown")
        }`;

        transfers.push({
          id,
          transfermarkt_transfer_id: transferId,
          transfermarkt_player_id,
          player_name,
          player_url: absUrl(playerHref),
          position,
          position_group: positionGroup(position),
          age: Number.isFinite(age) ? age : null,
          market_value_eur,
          direction,
          club_id: club.id,
          club_name: club.name,
          transfermarkt_club_id: club.transfermarkt_club_id,
          counterparty_club_name: counterparty.name,
          counterparty_club_id: counterparty.id,
          counterparty_club_url: counterparty.url,
          fee_eur,
          fee_text: feeText || null,
          is_loan,
          transfer_type,
          season,
          season_id: String(seasonId),
          date,
          nationality: nationalityCode(nationalityNames[0]) ?? null,
          nationality_name: nationalityNames[0] ?? null,
          source_url: sourceUrl,
          scraped_at: scrapedAt,
          raw_transfermarkt: { cells, counterparty, nationality_names: nationalityNames, fee_text: feeText },
        });
      });
  });
  return transfers;
}

export function ensureParent(file) {
  mkdirSync(dirname(file), { recursive: true });
}

export function writeJson(file, data) {
  ensureParent(file);
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
