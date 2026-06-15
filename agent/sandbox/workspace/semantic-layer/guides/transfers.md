# Transfers & rumors guide

Two distinct tables — do not confuse them:

## transfers (confirmed/completed)
- `transfers` holds **completed** club-side transfer records from per-club Transfermarkt transfers pages.
- One row per club per move: `direction = 'in'` (arrival; `counterparty_club_name` = club the player left)
  or `direction = 'out'` (departure; `counterparty_club_name` = club the player joined).
- A single move is recorded on **both** clubs when both are in the dataset (the selling club's 'out'
  and the buying club's 'in'). De-duplicate across clubs via `transfermarkt_transfer_id` if needed.
- `fee_eur`: euros. 0 = free transfer; NULL = undisclosed, loan without a fee, end-of-loan, or "-".
- `transfer_type`: permanent | loan | free | end_of_loan | unknown. `is_loan` is a convenience boolean.
- Transfermarkt does not expose a transfer **date** for most rows; `date` is usually NULL (set only for end-of-loan rows).
- Net spend: `SUM(fee_eur) FILTER (WHERE direction='in') - SUM(fee_eur) FILTER (WHERE direction='out')` per club.

## transfer_rumors (speculative)
- `transfer_rumors` holds rumor rows — **not** confirmed transfers.
- **status**: speculative (<40%), concrete (40-69%), advanced (≥70%) from `probability_pct`.
- **type**: transfer, loan, contract_extension. `reporter` names the source when exposed.
- League rumors are paginated and de-duplicated; coverage is the whole Bundesliga rumor board, not a single page.
- Join to `players` on `player_id` for full profile context. Foreign clubs appear as plain-text names.

Both carry Transfermarkt provenance: `data_source = 'transfermarkt'`, `source_url`, `scraped_at`, `raw_transfermarkt`.
