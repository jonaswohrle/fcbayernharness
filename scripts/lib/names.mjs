// Name & attribute pools for procedurally generating realistic squad depth.
// Marquee players are curated in clubs.mjs; depth players are synthesized from these pools.

export const FIRST_NAMES_DE = [
  "Leon", "Jonas", "Maximilian", "Niklas", "Tim", "Luca", "Felix", "Florian", "Jan", "Tom",
  "Lukas", "Julian", "Marvin", "Philipp", "Marco", "Kevin", "Pascal", "Robin", "Dennis", "Fabian",
  "Nico", "Henrik", "Moritz", "Sven", "Janik", "Elias", "Paul", "Jannik", "Tobias", "Sebastian",
];

export const FIRST_NAMES_INTL = [
  "Mateo", "Diego", "Bruno", "João", "André", "Pedro", "Lucas", "Mohammed", "Yusuf", "Omar",
  "Karim", "Ibrahim", "Ousmane", "Amadou", "Samuel", "Daniel", "David", "Noah", "Ryan", "Mason",
  "Hiroki", "Takuma", "Daichi", "Min-jae", "Hee-chan", "Eric", "Anthony", "Joshua", "Nathan", "Adrien",
];

export const LAST_NAMES_DE = [
  "Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Hoffmann", "Schäfer",
  "Koch", "Bauer", "Richter", "Klein", "Wolf", "Schröder", "Neumann", "Schwarz", "Zimmermann", "Braun",
  "Krüger", "Hofmann", "Hartmann", "Lange", "Werner", "Krause", "Lehmann", "Köhler", "Herrmann", "Walter",
];

export const LAST_NAMES_INTL = [
  "Silva", "Santos", "Costa", "Pereira", "Fernández", "García", "Martín", "López", "Diallo", "Traoré",
  "Touré", "Keïta", "Mendy", "Camara", "Yılmaz", "Demir", "Kaya", "Nakamura", "Tanaka", "Kim",
  "Park", "Andersson", "Eriksen", "Johansen", "Novák", "Horváth", "Kovač", "Petrović", "Marković", "Nielsen",
];

export const NATIONALITIES = [
  { code: "DE", name: "Germany", weight: 42 },
  { code: "FR", name: "France", weight: 7 },
  { code: "NL", name: "Netherlands", weight: 5 },
  { code: "AT", name: "Austria", weight: 5 },
  { code: "CH", name: "Switzerland", weight: 3 },
  { code: "ES", name: "Spain", weight: 3 },
  { code: "PT", name: "Portugal", weight: 3 },
  { code: "BR", name: "Brazil", weight: 4 },
  { code: "AR", name: "Argentina", weight: 2 },
  { code: "HR", name: "Croatia", weight: 2 },
  { code: "DK", name: "Denmark", weight: 2 },
  { code: "JP", name: "Japan", weight: 3 },
  { code: "KR", name: "South Korea", weight: 2 },
  { code: "US", name: "United States", weight: 2 },
  { code: "SN", name: "Senegal", weight: 2 },
  { code: "CI", name: "Ivory Coast", weight: 2 },
  { code: "MA", name: "Morocco", weight: 2 },
  { code: "TR", name: "Türkiye", weight: 2 },
  { code: "BE", name: "Belgium", weight: 2 },
  { code: "EN", name: "England", weight: 2 },
];

// Position taxonomy mirrors Transfermarkt's detailed positions.
export const POSITIONS = {
  GK: { group: "Goalkeeper", detailed: ["Goalkeeper"] },
  DF: {
    group: "Defender",
    detailed: ["Centre-Back", "Left-Back", "Right-Back"],
  },
  MF: {
    group: "Midfield",
    detailed: ["Defensive Midfield", "Central Midfield", "Attacking Midfield", "Left Midfield", "Right Midfield"],
  },
  FW: {
    group: "Attack",
    detailed: ["Centre-Forward", "Left Winger", "Right Winger", "Second Striker"],
  },
};

export const FEET = ["right", "right", "right", "left", "both"];

// Squad shape: how many players per position group a realistic Bundesliga squad carries.
export const SQUAD_SHAPE = [
  { group: "GK", count: 3 },
  { group: "DF", count: 9 },
  { group: "MF", count: 9 },
  { group: "FW", count: 7 },
];
