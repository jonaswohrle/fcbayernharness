---
description: Render Transfermarkt-style dashboards combining SQL, charts, and cards. Use for squad value leaderboards, rumour boards, age pyramids, top scorers, player comparisons, and contract expiry trackers.
---

# Render dashboard

Use for Transfermarkt-style rich dashboard answers. Combine SQL + charts + cards in one `finalize_answer`.

## Templates

### Market value leaderboard
```sql
SELECT name, club_name, market_value_eur, age, position
FROM players ORDER BY market_value_eur DESC LIMIT 10;
```
Chart: horizontal bar, xKey=name, yKey=market_value_eur, valueFormat=millions
Cards: top 3 players as player cards

### Squad value ranking (clubs)
```sql
SELECT name, squad_market_value_eur, average_age, foreigners
FROM club_value_ranking LIMIT 18;
```
Chart: bar by club name vs squad_market_value_eur

### Rumour board
```sql
SELECT player_name, current_club, linked_club, probability_pct, fee_estimate_eur, status
FROM transfer_rumors WHERE type = 'transfer'
ORDER BY probability_pct DESC LIMIT 8;
```
Chart: bar of player_name vs probability_pct
Cards: rumor cards for top 3

### Age pyramid
```sql
SELECT
  CASE WHEN age <= 21 THEN 'U21' WHEN age <= 25 THEN '22-25'
       WHEN age <= 29 THEN '26-29' ELSE '30+' END AS bucket,
  COUNT(*) AS cnt
FROM players GROUP BY 1 ORDER BY MIN(age);
```
Chart: column bar bucket vs cnt

### Top scorers
```sql
SELECT name, club_name, goals, assists, goals + assists AS contributions
FROM players WHERE position_group != 'Goalkeeper'
ORDER BY goals DESC LIMIT 10;
```

### Player comparison radar
Pick 2-4 players, query stats, build radar chart with axes: market_value_eur, goals, assists, age (inverted), appearances.

### Contract expiry tracker
```sql
SELECT name, club_name, market_value_eur, contract_until
FROM players WHERE contract_until <= 2026
ORDER BY market_value_eur DESC LIMIT 15;
```

## Presentation

The dashboard renders in the CANVAS (right pane), not inline in the chat. Compose it
cohesively so each block appears exactly once — never duplicate the same data:

- A few headline stat **cards** for the TOP entities (a distinct summary, e.g. with
  avg age / squad size / value — not a verbatim copy of the table's first rows).
- ONE primary **chart** for visual emphasis.
- ONE detail **table** for the full ranking (≤50 rows). Do NOT emit two tables of the
  same ranking.
- 2–5 `keyObservations` bullets.

Rules:

- Always call `create_chart` before referencing charts in `finalize_answer`.
- The `answer` text stays concise (1–6 sentences); it shows in the chat with a
  "Dashboard ready" affordance and again as the lede in the canvas.
- Use `table` for full rankings; charts for visual emphasis. Don't repeat the same
  ranking as both a table and a card list.
- In demo mode, list semantic files consulted in `semanticRefs`.
