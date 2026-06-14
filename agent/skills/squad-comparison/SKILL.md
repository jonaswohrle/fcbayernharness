---
description: Compare two or more Bundesliga clubs or players side by side — squad value, age, depth, top players, or head-to-head player stats. Use when the user asks to "compare", "vs", or "who is better/more valuable".
---

# Squad & player comparison

## Comparing clubs

Pull both rows from `clubs` (or `data/clubs.csv`) and compare:
`squad_market_value_eur`, `average_age`, `foreigners`, `squad_size`, `manager`, `stadium_capacity`.
Then surface each club's 3 most valuable players via `query_database`:

```sql
select club_name, name, position, market_value_eur
from players
where club_id in ('<a>','<b>')
order by club_id, market_value_eur desc;
```

Render a two-column comparison table, then a short verdict on where each club is stronger.

## Comparing players

Pull both player rows and compare age, position, market value, contract_until, and 2025/26 output
(goals/assists/appearances; clean sheets for GKs). Note positional context — only compare like with
like, and say so if positions differ.

Keep it to a tight comparison table + a one-paragraph takeaway. Cite values exactly.
