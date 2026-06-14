-- Transfermarkt source/provenance extensions.
--
-- Existing demo columns stay intact so the app and agent keep working. These
-- additive fields let real Transfermarkt-derived rows coexist with, or replace,
-- the old synthetic dataset through an explicit importer run.

alter table public.clubs
  add column if not exists transfermarkt_club_id text,
  add column if not exists transfermarkt_url text,
  add column if not exists source_url text,
  add column if not exists data_source text not null default 'synthetic',
  add column if not exists scraped_at timestamptz,
  add column if not exists raw_transfermarkt jsonb not null default '{}'::jsonb;

alter table public.players
  add column if not exists transfermarkt_player_id text,
  add column if not exists transfermarkt_url text,
  add column if not exists source_url text,
  add column if not exists data_source text not null default 'synthetic',
  add column if not exists scraped_at timestamptz,
  add column if not exists raw_transfermarkt jsonb not null default '{}'::jsonb;

alter table public.transfer_rumors
  add column if not exists transfermarkt_rumor_id text,
  add column if not exists transfermarkt_url text,
  add column if not exists linked_club_url text,
  add column if not exists source_url text,
  add column if not exists data_source text not null default 'synthetic',
  add column if not exists scraped_at timestamptz,
  add column if not exists raw_transfermarkt jsonb not null default '{}'::jsonb;

alter table public.news
  add column if not exists source_url text,
  add column if not exists data_source text not null default 'synthetic',
  add column if not exists scraped_at timestamptz,
  add column if not exists raw_transfermarkt jsonb not null default '{}'::jsonb;

create table if not exists public.transfermarkt_import_runs (
  id uuid primary key default gen_random_uuid(),
  season text,
  snapshot jsonb not null,
  stats jsonb not null default '{}'::jsonb,
  source_urls jsonb not null default '[]'::jsonb,
  imported_at timestamptz not null default now()
);

create index if not exists clubs_transfermarkt_id_idx
  on public.clubs (transfermarkt_club_id);
create index if not exists players_transfermarkt_id_idx
  on public.players (transfermarkt_player_id);
create index if not exists players_data_source_idx
  on public.players (data_source, club_id);
create index if not exists rumors_data_source_idx
  on public.transfer_rumors (data_source, date desc);
create index if not exists transfermarkt_import_runs_imported_idx
  on public.transfermarkt_import_runs (imported_at desc);
