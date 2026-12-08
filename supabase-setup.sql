-- Run this once in Supabase Dashboard > SQL Editor.
-- The classroom code is the access code. Use generated codes and do not put
-- student real names or other personal information in this game.

create table if not exists public.casino_teams (
  room_code text not null,
  team_id text not null,
  team_data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (room_code, team_id),
  check (room_code ~ '^[A-Z0-9]{4,12}$')
);

create table if not exists public.casino_reviews (
  room_code text not null,
  review_id text not null,
  review_data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (room_code, review_id),
  check (room_code ~ '^[A-Z0-9]{4,12}$')
);

alter table public.casino_teams enable row level security;
alter table public.casino_reviews enable row level security;
revoke all on public.casino_teams, public.casino_reviews from public, anon, authenticated;

create or replace function public.casino_read_room(p_room_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'Invalid classroom code';
  end if;
  return jsonb_build_object(
    'teams', coalesce((select jsonb_agg(team_data order by updated_at) from public.casino_teams where room_code = p_room_code), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(review_data order by updated_at) from public.casino_reviews where room_code = p_room_code), '[]'::jsonb)
  );
end;
$$;

create or replace function public.casino_upsert_team(p_room_code text, p_team_id text, p_team_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{4,12}$' or p_team_data->>'id' is distinct from p_team_id then
    raise exception 'Invalid classroom or team data';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_room_code));
  if exists (select 1 from public.casino_teams where room_code = p_room_code and team_id <> p_team_id and team_data->>'avatar' = p_team_data->>'avatar') then
    raise exception 'That group avatar is already in use';
  end if;
  insert into public.casino_teams(room_code, team_id, team_data, updated_at)
  values (p_room_code, p_team_id, p_team_data, now())
  on conflict (room_code, team_id) do update
  set team_data = excluded.team_data, updated_at = now();
end;
$$;

create or replace function public.casino_upsert_review(p_room_code text, p_review_id text, p_review_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{4,12}$' or p_review_data->>'id' is distinct from p_review_id then
    raise exception 'Invalid classroom or review data';
  end if;
  insert into public.casino_reviews(room_code, review_id, review_data, updated_at)
  values (p_room_code, p_review_id, p_review_data, now())
  on conflict (room_code, review_id) do update
  set review_data = excluded.review_data, updated_at = now();
end;
$$;

create or replace function public.casino_delete_review(p_room_code text, p_review_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'Invalid classroom code';
  end if;
  delete from public.casino_reviews where room_code = p_room_code and review_id = p_review_id;
end;
$$;

create or replace function public.casino_delete_team(p_room_code text, p_team_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'Invalid classroom code';
  end if;
  delete from public.casino_teams where room_code = p_room_code and team_id = p_team_id;
end;
$$;

revoke all on function public.casino_read_room(text) from public;
revoke all on function public.casino_upsert_team(text, text, jsonb) from public;
revoke all on function public.casino_upsert_review(text, text, jsonb) from public;
revoke all on function public.casino_delete_review(text, text) from public;
revoke all on function public.casino_delete_team(text, text) from public;
grant usage on schema public to anon, authenticated;
grant execute on function public.casino_read_room(text) to anon, authenticated;
grant execute on function public.casino_upsert_team(text, text, jsonb) to anon, authenticated;
grant execute on function public.casino_upsert_review(text, text, jsonb) to anon, authenticated;
grant execute on function public.casino_delete_review(text, text) to anon, authenticated;
grant execute on function public.casino_delete_team(text, text) to anon, authenticated;
