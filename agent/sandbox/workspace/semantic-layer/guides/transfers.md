# Transfers & rumors guide

- `transfer_rumors` holds rumor rows — not confirmed transfers.
- Transfermarkt-imported rows have `data_source = 'transfermarkt'`, `source_url`, `transfermarkt_url`, `scraped_at`, and raw HTML-derived provenance in `raw_transfermarkt`.
- **status**: speculative (<40%), concrete (40-69%), advanced (≥70%) from `probability_pct`.
- **type**: transfer, loan, contract_extension.
- Join to `players` on `player_id` for full profile context.
- Foreign suitors appear as plain-text `linked_club` names.
