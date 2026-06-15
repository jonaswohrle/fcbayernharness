-- Confirmed/completed transfers (arrivals + departures) scraped from per-club
-- Transfermarkt transfers pages. Distinct from public.transfer_rumors, which
-- holds speculative rumor rows. One row per club-side transfer record.

create table if not exists public.transfers (
  id text primary key,
  transfermarkt_transfer_id text,
  transfermarkt_player_id text,
  player_id text,
  player_name text not null,
  player_url text,
  position text,
  position_group text,
  age int,
  market_value_eur bigint,
  direction text not null,
  club_id text references public.clubs(id),
  club_name text,
  transfermarkt_club_id text,
  counterparty_club_name text,
  counterparty_club_id text,
  counterparty_club_url text,
  fee_eur bigint,
  fee_text text,
  is_loan boolean not null default false,
  transfer_type text,
  season text,
  season_id text,
  date date,
  source_url text,
  transfermarkt_url text,
  data_source text not null default 'transfermarkt',
  scraped_at timestamptz,
  raw_transfermarkt jsonb not null default '{}'::jsonb
);

create index if not exists transfers_club_idx on public.transfers (club_id);
create index if not exists transfers_player_idx on public.transfers (transfermarkt_player_id);
create index if not exists transfers_direction_idx on public.transfers (direction);
create index if not exists transfers_season_idx on public.transfers (season);
create index if not exists transfers_type_idx on public.transfers (transfer_type);
create index if not exists transfers_data_source_idx on public.transfers (data_source, club_id);
create index if not exists transfers_counterparty_idx on public.transfers (counterparty_club_id);
