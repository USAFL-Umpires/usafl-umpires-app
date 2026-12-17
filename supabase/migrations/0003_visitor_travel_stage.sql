-- How sure a visiting umpire is about coming. They can change it any time, unlike their answers, which lock on sending.
alter table public.applications
  add column travel_stage smallint check (travel_stage between 0 and 3),
  add column travel_stage_at timestamptz;
comment on column public.applications.travel_stage is 'Visiting umpires only, set by the umpire at any time: 0 following along, 1 hoping to come, 2 coming but not booked, 3 booked in';

create or replace function private.stamp_travel_stage() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.travel_stage is distinct from old.travel_stage then new.travel_stage_at = now();
  else new.travel_stage_at = old.travel_stage_at; end if;
  return new;
end $$;
create trigger stamp_travel_stage before update on public.applications
  for each row execute function private.stamp_travel_stage();
