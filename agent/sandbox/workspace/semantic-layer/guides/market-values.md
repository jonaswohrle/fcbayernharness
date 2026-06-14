# Market values guide (2025/26)

- All values in **euros** (`market_value_eur`). Display as €m (divide by 1e6).
- Prefer `data_source = 'transfermarkt'` rows for real scraped data when present.
- **Marquee** threshold: ≥ €30m (`is_marquee = true`).
- Club totals: use `clubs.squad_market_value_eur` or `SUM(players.market_value_eur)`.
- Rank players: `ORDER BY market_value_eur DESC`.
- Value changes: check `news` where `category = 'market_value'`.
