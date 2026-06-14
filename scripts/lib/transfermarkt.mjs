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

export function parseRumorsPage(html, sourceUrl, scrapedAt) {
  const $ = cheerio.load(html);
  const rumors = [];
  $("table.items tbody tr.odd, table.items tbody tr.even").each((_, row) => {
    const $row = $(row);
    const playerLink = $row.find("a[href*='/profil/spieler/']").first();
    const playerHref = playerLink.attr("href");
    const transfermarkt_player_id = playerIdFromUrl(playerHref);
    const player_name = normalizeText(playerLink.attr("title")) || normalizeText(playerLink.text());
    if (!transfermarkt_player_id || !player_name) return;
    const cells = $row.find("td").toArray().map((td) => normalizeText($(td).text()));
    const clubLinks = $row
      .find("a[href*='/startseite/verein/'], a[href*='/kader/verein/']")
      .toArray()
      .map((a) => ({ name: normalizeText($(a).attr("title") || $(a).text()), url: absUrl($(a).attr("href")) }))
      .filter((c) => c.name);
    const fee_estimate_eur = parseMoney(cells.find((cell) => /€/.test(cell)) ?? "");
    const probabilityText = cells.find((cell) => /%/.test(cell)) ?? "";
    const probability_pct = Number.parseInt(probabilityText.replace(/[^\d]/g, ""), 10);
    const linkedClub = clubLinks.at(-1);
    const currentClub = clubLinks[0];
    const date = cells.find((cell) => parseTransfermarktDate(cell)) ?? null;
    const id = `tm-rumor-${transfermarkt_player_id}-${slug(linkedClub?.name ?? "unknown")}`;
    rumors.push({
      id,
      player_id: null,
      player_name,
      current_club: currentClub?.name ?? null,
      current_club_id: null,
      linked_club: linkedClub?.name ?? null,
      type: "transfer",
      fee_estimate_eur,
      probability_pct: Number.isFinite(probability_pct) ? probability_pct : null,
      status: Number.isFinite(probability_pct)
        ? probability_pct >= 70
          ? "advanced"
          : probability_pct >= 40
            ? "concrete"
            : "speculative"
        : "reported",
      source: "Transfermarkt rumors",
      date: date ? parseTransfermarktDate(date) : scrapedAt.slice(0, 10),
      summary: `${player_name}${linkedClub?.name ? ` has been linked with ${linkedClub.name}` : " appears in Transfermarkt rumor listings"}.`,
      source_url: sourceUrl,
      scraped_at: scrapedAt,
      transfermarkt_rumor_id: id,
      transfermarkt_url: absUrl(playerHref),
      linked_club_url: linkedClub?.url ?? null,
      raw_transfermarkt: { cells, clubs: clubLinks, probability_text: probabilityText },
    });
  });
  return rumors;
}

export function ensureParent(file) {
  mkdirSync(dirname(file), { recursive: true });
}

export function writeJson(file, data) {
  ensureParent(file);
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
