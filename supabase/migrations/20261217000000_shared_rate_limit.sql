-- One counter per IP hash and action kind, shared by every Vercel instance.
create table public.rate_limits (
  bucket text not null,
  key_hash text not null,
  hits integer not null,
  expires_at timestamptz not null,
  primary key (bucket, key_hash)
);
create index rate_limits_expires_at_idx on public.rate_limits (expires_at);

alter table public.rate_limits enable row level security;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_key text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  current_hits integer;
begin
  insert into rate_limits (bucket, key_hash, hits, expires_at)
  values (p_bucket, p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (bucket, key_hash) do update
    set hits = case when rate_limits.expires_at <= now() then 1 else rate_limits.hits + 1 end,
        expires_at = case when rate_limits.expires_at <= now() then now() + make_interval(secs => p_window_seconds) else rate_limits.expires_at end
  returning hits into current_hits;
  return current_hits <= p_limit;
end;
$$;

revoke all on public.rate_limits from anon, authenticated;
revoke execute on function public.consume_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant select, insert, update on public.rate_limits to service_role;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to service_role;

create or replace function public.purge_expired_rate_limits() returns integer
language sql
security invoker
set search_path = public
as $$
  with gone as (delete from rate_limits where expires_at < now() - interval '7 days' returning 1)
  select count(*)::integer from gone;
$$;

revoke execute on function public.purge_expired_rate_limits() from public, anon, authenticated;
grant delete on public.rate_limits to service_role;
grant execute on function public.purge_expired_rate_limits() to service_role;

-- After applying this migration, schedule daily cleanup in Supabase SQL Editor:
-- select cron.schedule('purge-expired-rate-limits', '0 4 * * *', 'select public.purge_expired_rate_limits()');
