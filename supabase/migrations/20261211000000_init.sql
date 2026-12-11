-- Bareng room engine: shared by Kapan Nih? (schedule), Sepakat (poll), Titip (list).
-- The browser never talks to these tables directly: the Next.js server uses the
-- service-role key. RLS is on with no policies, so the anon key can read nothing.

create extension if not exists pgcrypto;

create table public.rooms (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]{6,16}$'),
  type             text not null check (type in ('schedule', 'poll', 'list')),
  title            text not null check (char_length(title) between 1 and 80),
  description      text check (char_length(description) <= 280),
  config           jsonb not null default '{}'::jsonb,
  admin_token_hash text not null,
  status           text not null default 'open' check (status in ('open', 'closed')),
  final            jsonb,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null default now() + interval '90 days'
);

create table public.participants (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  token_hash text not null,
  created_at timestamptz not null default now(),
  unique (room_id, token_hash)
);
create index participants_room_id_idx on public.participants (room_id);

create table public.entries (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  kind           text not null,  -- 'availability' | 'vote' | 'item'
  key            text not null,  -- e.g. the ISO date for availability
  payload        jsonb not null default '{}'::jsonb,
  updated_at     timestamptz not null default now(),
  unique (participant_id, kind, key)
);
create index entries_room_id_idx on public.entries (room_id);

alter table public.rooms        enable row level security;
alter table public.participants enable row level security;
alter table public.entries      enable row level security;

-- Swap one participant's entries of a kind in a single transaction.
create or replace function public.replace_entries(
  p_room_id uuid,
  p_participant_id uuid,
  p_kind text,
  p_entries jsonb
) returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from entries where participant_id = p_participant_id and kind = p_kind;
  insert into entries (room_id, participant_id, kind, key, payload)
  select p_room_id, p_participant_id, p_kind, e->>'key', coalesce(e->'payload', '{}'::jsonb)
  from jsonb_array_elements(p_entries) as e;
end;
$$;

revoke execute on function public.replace_entries(uuid, uuid, text, jsonb) from public, anon, authenticated;

-- Remove expired rooms (participants and entries cascade). Schedule daily with
-- pg_cron in the Supabase dashboard:
--   select cron.schedule('purge-expired-rooms', '0 3 * * *', 'select public.purge_expired_rooms()');
create or replace function public.purge_expired_rooms() returns integer
language sql
security invoker
set search_path = public
as $$
  with gone as (delete from rooms where expires_at < now() returning 1)
  select count(*)::integer from gone;
$$;

revoke execute on function public.purge_expired_rooms() from public, anon, authenticated;
