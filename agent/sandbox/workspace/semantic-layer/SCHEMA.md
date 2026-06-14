# SQL Schema Reference (2025/26)

All data is in Supabase `public` schema. Use `query_database` — read-only SELECT/WITH only.

## clubs (18 rows)
`id`, `name`, `short_name`, `city`, `stadium`, `stadium_capacity`, `founded`, `nickname`,
`primary_color`, `secondary_color`, `manager`, `season`, `squad_size`, `squad_market_value_eur`,
`average_age`, `foreigners`, `captain`, `transfermarkt_club_id`, `transfermarkt_url`, `source_url`,
`data_source`, `scraped_at`, `raw_transfermarkt`

## players (502 rows)
`id`, `name`, `club_id`, `club_name`, `position`, `position_group`, `shirt_number`,
`date_of_birth`, `age`, `nationality`, `nationality_name`, `height_cm`, `foot`,
`market_value_eur`, `contract_until`, `joined_year`, `joined_from`, `is_captain`, `is_marquee`,
`appearances`, `goals`, `assists`, `minutes`, `yellow_cards`, `red_cards`, `clean_sheets`, `goals_conceded`,
`transfermarkt_player_id`, `transfermarkt_url`, `source_url`, `data_source`, `scraped_at`, `raw_transfermarkt`

## transfer_rumors (55 rows)
`id`, `player_id`, `player_name`, `current_club`, `current_club_id`, `linked_club`,
`type`, `fee_estimate_eur`, `probability_pct`, `status`, `source`, `date`, `summary`,
`transfermarkt_rumor_id`, `transfermarkt_url`, `linked_club_url`, `source_url`, `data_source`, `scraped_at`,
`raw_transfermarkt`

## news (63 rows)
`id`, `date`, `category`, `club_id`, `player_id`, `headline`, `summary`, `source`, `source_url`,
`data_source`, `scraped_at`, `raw_transfermarkt`

Use `data_source = 'transfermarkt'` when the user asks for real scraped Transfermarkt rows. Synthetic
rows remain possible in older databases or demo-only imports.

## view: club_value_ranking
Pre-sorted squad value leaderboard: `id`, `name`, `squad_market_value_eur`, `average_age`, `foreigners`

## Example queries

```sql
-- Top 10 most valuable players
SELECT name, club_name, market_value_eur, age, position
FROM players ORDER BY market_value_eur DESC LIMIT 10;

-- U21 gems
SELECT name, club_name, market_value_eur, age
FROM players WHERE age <= 21 ORDER BY market_value_eur DESC LIMIT 10;

-- Squad value ranking
SELECT * FROM club_value_ranking;

-- Likely departures
SELECT player_name, current_club, linked_club, probability_pct, fee_estimate_eur
FROM transfer_rumors WHERE type = 'transfer' ORDER BY probability_pct DESC LIMIT 10;
```
