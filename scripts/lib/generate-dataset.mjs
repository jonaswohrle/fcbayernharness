// Deterministic Bundesliga 2025/26 demo-dataset generator (in-memory only).
// Used by scripts/ingest.mjs — no files written.

import { CLUBS, SEASON } from "./clubs.mjs";
import {
  FEET,
  FIRST_NAMES_DE,
  FIRST_NAMES_INTL,
  LAST_NAMES_DE,
  LAST_NAMES_INTL,
  NATIONALITIES,
  POSITIONS,
  SQUAD_SHAPE,
} from "./names.mjs";

const SEASON_END_YEAR = 2026;

function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slug(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function groupOfDetailed(detailed) {
  for (const [g, def] of Object.entries(POSITIONS)) {
    if (def.detailed.includes(detailed)) return def.group;
  }
  return "Midfield";
}

function fmtEUR(v) {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 2)}m`;
  if (v >= 1_000) return `€${Math.round(v / 1_000)}k`;
  return `€${v}`;
}

export function generateDataset(seed = 20262026) {
  const rng = makeRng(seed);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const rint = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
  const chance = (p) => rng() < p;

  function weightedNationality() {
    const total = NATIONALITIES.reduce((s, n) => s + n.weight, 0);
    let r = rng() * total;
    for (const n of NATIONALITIES) {
      r -= n.weight;
      if (r <= 0) return n;
    }
    return NATIONALITIES[0];
  }

  const NATIONALITY_NAME = Object.fromEntries(
    [
      ...NATIONALITIES.map((n) => [n.code, n.name]),
      ["CA", "Canada"], ["BF", "Burkina Faso"], ["EC", "Ecuador"], ["CZ", "Czech Republic"],
      ["NG", "Nigeria"], ["FI", "Finland"], ["NO", "Norway"], ["DZ", "Algeria"], ["GN", "Guinea"],
      ["SI", "Slovenia"], ["SE", "Sweden"], ["TN", "Tunisia"], ["IT", "Italy"], ["HU", "Hungary"],
      ["PL", "Poland"], ["RS", "Serbia"], ["XK", "Kosovo"], ["BA", "Bosnia & Herzegovina"],
      ["GR", "Greece"], ["AU", "Australia"], ["EE", "Estonia"], ["GH", "Ghana"],
    ],
  );
  const natName = (code) => NATIONALITY_NAME[code] ?? code;

  function heightForPosition(detailed) {
    if (detailed === "Goalkeeper") return rint(188, 197);
    if (detailed === "Centre-Back") return rint(185, 195);
    if (detailed.includes("Forward") || detailed.includes("Striker")) return rint(178, 192);
    return rint(172, 186);
  }

  function marketValueHistory(current, age) {
    const history = [];
    const points = [
      `${SEASON_END_YEAR - 3}-01-01`,
      `${SEASON_END_YEAR - 2}-06-15`,
      `${SEASON_END_YEAR - 1}-06-15`,
      `${SEASON_END_YEAR - 1}-12-15`,
      `${SEASON_END_YEAR}-01-31`,
    ];
    const rising = age <= 24;
    let v = current;
    for (let i = points.length - 1; i >= 0; i--) {
      history.unshift({ date: points[i], value: Math.max(250_000, Math.round(v / 250_000) * 250_000) });
      const drift = rising ? rint(70, 92) / 100 : rint(104, 122) / 100;
      v = Math.round(v * drift);
    }
    history[history.length - 1].value = current;
    return history;
  }

  function seasonStats(detailed, marketValue) {
    const star = marketValue >= 30_000_000;
    const apps = star ? rint(15, 21) : rint(4, 21);
    if (detailed === "Goalkeeper") {
      return {
        appearances: apps,
        minutes: apps * 90,
        goals_conceded: Math.round(apps * (rng() * 0.6 + 0.9)),
        clean_sheets: Math.floor(apps * (rng() * 0.3 + 0.1)),
        yellow_cards: rint(0, 3),
        red_cards: chance(0.03) ? 1 : 0,
      };
    }
    const isStriker = detailed.includes("Forward") || detailed.includes("Striker");
    const isWide = detailed.includes("Winger") || detailed === "Attacking Midfield";
    let goalRate = 0.05;
    let assistRate = 0.08;
    if (isStriker) { goalRate = star ? 0.6 : 0.3; assistRate = star ? 0.2 : 0.12; }
    else if (isWide) { goalRate = star ? 0.35 : 0.18; assistRate = star ? 0.35 : 0.18; }
    else if (detailed.includes("Midfield")) { goalRate = 0.1; assistRate = star ? 0.2 : 0.12; }
    else { goalRate = 0.04; assistRate = 0.06; }
    const goals = Math.max(0, Math.round(apps * goalRate * (rng() * 0.5 + 0.75)));
    const assists = Math.max(0, Math.round(apps * assistRate * (rng() * 0.5 + 0.75)));
    return {
      appearances: apps,
      minutes: apps * rint(55, 88),
      goals,
      assists,
      yellow_cards: rint(0, 6),
      red_cards: chance(0.04) ? 1 : 0,
    };
  }

  const PREVIOUS_CLUBS = [
    "Youth academy", "RB Salzburg", "Ajax", "FC Porto", "Olympique Lyon", "Stade Rennais",
    "Genk", "Club Brugge", "Sporting CP", "Benfica", "Sociedad", "Villarreal", "Atalanta",
    "Bologna", "PSV", "Feyenoord", "Celtic", "Rangers", "2. Bundesliga side", "domestic rival",
  ];

  function buildPlayer(raw, club, usedNumbers, curated = false) {
    const [name, detailed, birthYear, nat, mv, shirt, foot] = raw;
    const realAge = SEASON_END_YEAR - 1 - birthYear;
    const dobMonth = rint(1, 12);
    const dobDay = rint(1, 28);
    const contractUntil = SEASON_END_YEAR + rint(0, 4);
    const earliest = Math.max(club.founded, SEASON_END_YEAR - 10, birthYear + 17);
    const joinedYear = rint(Math.min(earliest, SEASON_END_YEAR - 1), SEASON_END_YEAR - 1);
    const academyGraduate = joinedYear <= birthYear + 19;
    const player = {
      id: `${club.id}__${slug(name)}`,
      name,
      club_id: club.id,
      club_name: club.name,
      position: detailed,
      position_group: groupOfDetailed(detailed),
      shirt_number: shirt ?? rint(12, 39),
      date_of_birth: `${birthYear}-${String(dobMonth).padStart(2, "0")}-${String(dobDay).padStart(2, "0")}`,
      age: Math.max(16, realAge),
      nationality: nat,
      nationality_name: natName(nat),
      height_cm: heightForPosition(detailed),
      foot: foot ?? pick(FEET),
      market_value_eur: mv,
      market_value_history: marketValueHistory(mv, Math.max(16, realAge)),
      contract_until: contractUntil,
      joined_year: joinedYear,
      joined_from: academyGraduate ? "Youth academy" : curated ? "—" : pick(PREVIOUS_CLUBS),
      is_captain: false,
      is_marquee: mv >= 30_000_000,
    };
    player.stats = seasonStats(detailed, mv);
    return player;
  }

  function generateDepthPlayer(club, groupKey, usedNumbers) {
    const def = POSITIONS[groupKey];
    const detailed = pick(def.detailed);
    const nat = weightedNationality();
    const isGerman = nat.code === "DE";
    const first = isGerman ? pick(FIRST_NAMES_DE) : (chance(0.5) ? pick(FIRST_NAMES_DE) : pick(FIRST_NAMES_INTL));
    const last = isGerman ? pick(LAST_NAMES_DE) : (chance(0.6) ? pick(LAST_NAMES_INTL) : pick(LAST_NAMES_DE));
    const name = `${first} ${last}`;
    const birthYear = SEASON_END_YEAR - rint(18, 33);
    const mv = pick([400_000, 600_000, 800_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000, 7_000_000]);
    let shirt = rint(12, 45);
    while (usedNumbers.has(shirt)) shirt = rint(12, 45);
    usedNumbers.add(shirt);
    return buildPlayer([name, detailed, birthYear, nat.code, mv, shirt], club, usedNumbers);
  }

  const clubs = [];
  const players = [];

  for (const club of CLUBS) {
    const usedNumbers = new Set();
    const squad = [];
    for (const raw of club.players) {
      if (raw[5]) usedNumbers.add(raw[5]);
      squad.push(buildPlayer(raw, club, usedNumbers, true));
    }
    const counts = { GK: 0, DF: 0, MF: 0, FW: 0 };
    for (const p of squad) {
      if (p.position_group === "Goalkeeper") counts.GK++;
      else if (p.position_group === "Defender") counts.DF++;
      else if (p.position_group === "Midfield") counts.MF++;
      else counts.FW++;
    }
    for (const { group, count } of SQUAD_SHAPE) {
      while (counts[group] < count) {
        squad.push(generateDepthPlayer(club, group, usedNumbers));
        counts[group]++;
      }
    }
    const outfield = squad.filter((p) => p.position !== "Goalkeeper");
    const captain = outfield.reduce((a, b) => (b.age >= 27 && b.market_value_eur > a.market_value_eur ? b : a), outfield[0]);
    if (captain) captain.is_captain = true;

    const squadValue = squad.reduce((s, p) => s + p.market_value_eur, 0);
    const avgAge = squad.reduce((s, p) => s + p.age, 0) / squad.length;
    const foreigners = squad.filter((p) => p.nationality !== "DE").length;

    clubs.push({
      id: club.id,
      name: club.name,
      short_name: club.shortName,
      city: club.city,
      stadium: club.stadium,
      stadium_capacity: club.capacity,
      founded: club.founded,
      nickname: club.nickname,
      primary_color: club.colors[0],
      secondary_color: club.colors[1],
      manager: club.manager,
      season: SEASON,
      squad_size: squad.length,
      squad_market_value_eur: squadValue,
      average_age: Math.round(avgAge * 10) / 10,
      foreigners,
      captain: captain ? captain.name : null,
    });
    players.push(...squad);
  }

  const FOREIGN_SUITORS = [
    "Manchester City", "Real Madrid", "FC Barcelona", "Liverpool", "Arsenal", "Chelsea",
    "Paris Saint-Germain", "Juventus", "Inter Milan", "AC Milan", "Atlético Madrid",
    "Tottenham", "Manchester United", "Newcastle United", "Al-Hilal", "Al-Nassr",
  ];
  const RUMOR_SOURCES = ["Sky Sport DE", "Bild", "kicker", "Fabrizio Romano", "The Athletic", "Florian Plettenberg", "L'Équipe"];

  const rumors = [];
  const marquee = players.filter((p) => p.is_marquee || p.market_value_eur >= 18_000_000);
  for (let i = 0; i < 55; i++) {
    const player = pick(marquee);
    const toForeign = chance(0.55);
    const otherClubs = CLUBS.filter((c) => c.id !== player.club_id);
    const toClub = toForeign ? pick(FOREIGN_SUITORS) : pick(otherClubs).name;
    const type = chance(0.15) ? "contract_extension" : chance(0.2) ? "loan" : "transfer";
    const feeBase = type === "contract_extension" ? 0 : Math.round((player.market_value_eur * (rint(80, 140) / 100)) / 1_000_000) * 1_000_000;
    const probability = type === "contract_extension" ? rint(30, 70) : rint(10, 80);
    const status = probability >= 70 ? "advanced" : probability >= 40 ? "concrete" : "speculative";
    const month = rint(1, 6);
    rumors.push({
      id: `rumor-${i + 1}`,
      player_id: player.id,
      player_name: player.name,
      current_club: player.club_name,
      current_club_id: player.club_id,
      linked_club: type === "contract_extension" ? player.club_name : toClub,
      type,
      fee_estimate_eur: feeBase,
      probability_pct: probability,
      status,
      source: pick(RUMOR_SOURCES),
      date: `${SEASON_END_YEAR}-${String(month).padStart(2, "0")}-${String(rint(1, 28)).padStart(2, "0")}`,
      summary:
        type === "contract_extension"
          ? `${player.name} is in talks to extend his contract at ${player.club_name}; talks described as ${status}.`
          : `${player.name} (${player.club_name}) is linked with a ${type === "loan" ? "loan move" : "transfer"} to ${toClub}. Reported fee around ${fmtEUR(feeBase)}; deal currently ${status} (${probability}% likelihood).`,
    });
  }

  const news = [];
  let newsId = 1;
  function addNews(item) {
    news.push({ id: `news-${newsId++}`, ...item });
  }
  for (let i = 0; i < CLUBS.length; i += 2) {
    const home = clubs[i];
    const away = clubs[(i + 1) % clubs.length];
    const hg = rint(0, 4);
    const ag = rint(0, 3);
    addNews({
      date: `${SEASON_END_YEAR}-02-${String(rint(1, 28)).padStart(2, "0")}`,
      category: "match",
      club_id: home.id,
      player_id: null,
      headline: `${home.short_name} ${hg}-${ag} ${away.short_name}`,
      summary: `${home.name} ${hg > ag ? "beat" : hg === ag ? "drew with" : "lost to"} ${away.name} ${hg}-${ag} at the ${home.stadium}.`,
      source: pick(RUMOR_SOURCES),
    });
  }
  for (const r of rumors.slice(0, 24)) {
    addNews({
      date: r.date,
      category: "transfer",
      club_id: r.current_club_id,
      player_id: r.player_id,
      headline: `${r.player_name} linked with ${r.linked_club}`,
      summary: r.summary,
      source: r.source,
    });
  }
  for (const p of marquee.slice(0, 18)) {
    const last = p.market_value_history.at(-1).value;
    const prev = p.market_value_history.at(-2).value;
    if (last !== prev) {
      addNews({
        date: `${SEASON_END_YEAR}-01-31`,
        category: "market_value",
        club_id: p.club_id,
        player_id: p.id,
        headline: `${p.name}'s market value ${last > prev ? "rises" : "drops"} to ${fmtEUR(last)}`,
        summary: `${p.name} (${p.club_name}) saw his market value ${last > prev ? "increase" : "decrease"} from ${fmtEUR(prev)} to ${fmtEUR(last)} in the latest update.`,
        source: "Transfermarkt",
      });
    }
  }
  for (let i = 0; i < 12; i++) {
    const p = pick(players);
    const injury = chance(0.6);
    addNews({
      date: `${SEASON_END_YEAR}-0${rint(1, 3)}-${String(rint(1, 28)).padStart(2, "0")}`,
      category: injury ? "injury" : "contract",
      club_id: p.club_id,
      player_id: p.id,
      headline: injury ? `${p.name} sidelined with injury` : `${p.name} nears new deal at ${p.club_name}`,
      summary: injury
        ? `${p.name} (${p.club_name}) is expected to miss ${rint(2, 8)} weeks with a ${pick(["hamstring", "ankle", "knee", "muscular"])} injury.`
        : `${p.name} is closing in on a contract extension at ${p.club_name} through ${p.contract_until + 1}.`,
      source: pick(RUMOR_SOURCES),
    });
  }

  return {
    meta: {
      season: SEASON,
      generated_at: new Date().toISOString(),
      note: "Curated demo dataset. Club identities are real; marquee players reflect real Bundesliga names with realistic attributes; squad depth and all numbers are synthesized for demo purposes.",
      counts: { clubs: clubs.length, players: players.length, rumors: rumors.length, news: news.length },
      total_market_value_eur: clubs.reduce((s, c) => s + c.squad_market_value_eur, 0),
    },
    clubs,
    players,
    rumors,
    news,
  };
}
