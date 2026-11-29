-- Fixturely: one row per event. Run this once in the Supabase SQL editor (or `supabase db push`).
--
-- Access model
--   * Only signed-in organisers can see their own events (no public access).
--   * An event can be edited from creation until its end date (UTC). After that it is read-only,
--     so the organiser can still open it and export the JSON.
--   * A daily job deletes events 7 days after they end.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique
              check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company     text not null,
  name        text not null,
  start_date  date not null,
  end_date    date not null,
  state       jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint events_dates check (end_date >= start_date),
  -- Keeps a single event well inside the free-plan database (logos are downscaled client-side).
  constraint events_state_size check (pg_column_size(state) < 3000000)
);

create index if not exists events_owner_idx on public.events (owner);
create index if not exists events_end_idx on public.events (end_date);

-- updated_at bookkeeping
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists events_touch on public.events;
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();

-- The link (slug) and owner never change after creation.
create or replace function public.events_lock_columns() returns trigger
language plpgsql as $$
begin
  if new.slug <> old.slug or new.owner <> old.owner then
    raise exception 'slug and owner cannot be changed';
  end if;
  return new;
end $$;

drop trigger if exists events_lock on public.events;
create trigger events_lock before update on public.events
  for each row execute function public.events_lock_columns();

-- Row level security
alter table public.events enable row level security;

drop policy if exists "owner can read" on public.events;
create policy "owner can read" on public.events
  for select to authenticated
  using (owner = auth.uid());

drop policy if exists "owner can create" on public.events;
create policy "owner can create" on public.events
  for insert to authenticated
  with check (owner = auth.uid() and end_date >= current_date);

drop policy if exists "owner can edit until the end date" on public.events;
create policy "owner can edit until the end date" on public.events
  for update to authenticated
  using (owner = auth.uid() and end_date >= current_date)
  with check (owner = auth.uid());

drop policy if exists "owner can delete" on public.events;
create policy "owner can delete" on public.events
  for delete to authenticated
  using (owner = auth.uid());

-- Daily clean-up: remove events 7 days after they end (03:15 UTC).
-- pg_cron is available on the free plan; enable it under Database → Extensions if this fails.
create extension if not exists pg_cron with schema pg_catalog;
select cron.unschedule('matchday-expire-events')
  where exists (select 1 from cron.job where jobname = 'matchday-expire-events');
select cron.schedule(
  'matchday-expire-events',
  '15 3 * * *',
  $$delete from public.events where end_date < current_date - 7$$
);
