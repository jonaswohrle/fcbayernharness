-- Football0 Bundesliga 2025/26 schema (read-only demo data).
create table if not exists public.clubs (
  id text primary key,
  name text not null,
  short_name text not null,
  city text,
  stadium text,
  stadium_capacity int,
  founded int,
  nickname text,
  primary_color text,
  secondary_color text,
  manager text,
  season text,
  squad_size int,
  squad_market_value_eur bigint,
  average_age numeric,
  foreigners int,
  captain text
);

create table if not exists public.players (
  id text primary key,
  name text not null,
  club_id text references public.clubs(id),
  club_name text,
  position text,
  position_group text,
  shirt_number int,
  date_of_birth date,
  age int,
  nationality text,
  nationality_name text,
  height_cm int,
  foot text,
  market_value_eur bigint,
  contract_until int,
  joined_year int,
  joined_from text,
  is_captain boolean default false,
  is_marquee boolean default false,
  appearances int,
  goals int,
  assists int,
  minutes int,
  yellow_cards int,
  red_cards int,
  clean_sheets int,
  goals_conceded int
);

create table if not exists public.transfer_rumors (
  id text primary key,
  player_id text references public.players(id),
  player_name text,
  current_club text,
  current_club_id text,
  linked_club text,
  type text,
  fee_estimate_eur bigint,
  probability_pct int,
  status text,
  source text,
  date date,
  summary text
);

create table if not exists public.news (
  id text primary key,
  date date,
  category text,
  club_id text,
  player_id text,
  headline text,
  summary text,
  source text
);

create index if not exists players_club_idx on public.players (club_id);
create index if not exists players_value_idx on public.players (market_value_eur desc);
create index if not exists players_position_idx on public.players (position_group);
create index if not exists rumors_player_idx on public.transfer_rumors (player_id);

-- Convenience view: squad value leaderboard.
create or replace view public.club_value_ranking as
  select id, name, squad_market_value_eur, average_age, foreigners
  from public.clubs order by squad_market_value_eur desc;
