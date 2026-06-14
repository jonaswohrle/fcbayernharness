---
description: Build an in-depth scouting report on a single Bundesliga player — profile, market value trajectory, output, role, and transfer outlook. Use when the user asks to "scout", "profile", "do a deep dive on", or "give me a full report on" a player.
---

# Scouting report

Produce a structured, scout-style report on one player.

## Steps

1. **Locate the player.** `grep -i "<name>" /workspace/semantic-layer/data/players.csv` to get the
   row, or read the player's club file `clubs/<club-id>.md`. Confirm you have the right person (watch
   for duplicate surnames across clubs).
2. **Pull the full profile.** Read the player's fields from `data/players.json` (use `jq`) for
   `market_value_history`, contract, joined info, and season stats. Or `query_database` the
   `players` row.
3. **Context vs peers.** Query the database for how the player ranks among same-position players by
   market value and output (goals+assists), and within their own club.
4. **Transfer outlook.** `grep` the player in `data/transfer_rumors.csv` (or query `transfer_rumors`)
   and check `news` for related items.

## Report shape

- **Snapshot:** name, age, nationality, club, position, shirt, height, foot.
- **Market value:** current value + trajectory (rising/falling) from `market_value_history`.
- **Contract:** until year, joined year/from.
- **2025/26 output:** appearances, goals, assists (or clean sheets for GKs), minutes, cards.
- **Role & profile:** one paragraph on where they fit and their level (marquee / key / squad).
- **Transfer outlook:** any rumors, linked clubs, fee estimates, probability.
- **Verdict:** a concise scout's bottom line.

Use a compact table for the snapshot + stats. Cite values exactly (euros → €m).
