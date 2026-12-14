-- Allow the next three Barengin apps to share the existing room engine.
alter table public.rooms drop constraint rooms_type_check;
alter table public.rooms add constraint rooms_type_check
  check (type in ('schedule', 'poll', 'list', 'draw', 'bill', 'signup'));

-- Gift assignments must be replaced together, so nobody reads a mixed draw.
create or replace function public.replace_room_entries(
  p_room_id uuid,
  p_kind text,
  p_entries jsonb
) returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if exists (
    select 1 from jsonb_array_elements(p_entries) as e
    where not exists (
      select 1 from participants p
      where p.id = (e->>'participantId')::uuid and p.room_id = p_room_id
    )
  ) then
    raise exception 'Participant is not in this room';
  end if;

  delete from entries where room_id = p_room_id and kind = p_kind;
  insert into entries (room_id, participant_id, kind, key, payload)
  select p_room_id, (e->>'participantId')::uuid, p_kind, e->>'key', coalesce(e->'payload', '{}'::jsonb)
  from jsonb_array_elements(p_entries) as e;
end;
$$;
