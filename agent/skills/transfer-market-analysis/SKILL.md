---
description: Analyze the Bundesliga transfer market — rumors, linked moves, fees, expiring contracts, and value trends. Use when the user asks about transfers, rumors, "who might leave/join", expiring contracts, or market-value movers.
---

# Transfer-market analysis

## Tools

- Rumors: `transfer_rumors` table / `data/transfer_rumors.csv`
  (columns: player, current_club, linked_club, type, fee_estimate_eur, probability_pct, status, source).
- Expiring contracts: `players.contract_until` (smaller = sooner). 2026 = expiring next summer.
- Value movers: `market_value_history` in `data/players.json`, and `news.category = 'market_value'`.

## Playbook

- **"Who's linked with a move?"** → query `transfer_rumors`, order by `probability_pct desc`. Group by
  status (advanced > concrete > speculative). Show player, current → linked club, fee, probability.
- **"Biggest potential transfers"** → order rumors by `fee_estimate_eur desc` where `type = 'transfer'`.
- **"Expiring contracts"** → `select name, club_name, contract_until, market_value_eur from players
  where contract_until <= 2026 order by market_value_eur desc`.
- **"Value risers/fallers"** → compare first vs last `market_value_history` snapshot (via `jq`), or use
  `news` value-change items.

Always state probabilities and `status` honestly, and attribute the `source`. Note that fees are
reported estimates, and that this is a demo dataset for 2025/26.
