-- Twice-daily temperature records. Does not touch the shopping list.

-- Today's date at the shop. Change the time zone here (and in
-- src/lib/temperature.ts) if the shop is not in the UK.
create function public.shop_today()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'Europe/London')::date $$;

-- 1. Limits: one row per monitored section. Empty means "not set yet".
create table public.temperature_limits (
  section    text primary key,
  min_c      numeric(4, 1) check (min_c between -50 and 60),
  max_c      numeric(4, 1) check (max_c between -50 and 60),
  updated_at timestamptz not null default now(),

  constraint lowest_not_above_highest check (min_c <= max_c)
);

insert into public.temperature_limits (section)
values ('Freezer'), ('Dairy'), ('Soft Drinks'), ('Cakes');

-- 2. Readings: rows are only ever added. A correction is a new row pointing
--    at the reading it replaces, so the original is always kept.
create table public.temperature_readings (
  id                uuid primary key default gen_random_uuid(),
  reading_date      date not null,
  section           text not null references public.temperature_limits (section),
  period            text not null,
  temperature_c     numeric(4, 1) not null,
  recorded_by       text,
  created_at        timestamptz not null default now(),
  corrects_id       uuid references public.temperature_readings (id),
  correction_reason text,
  -- The limits that applied when the reading was taken.
  min_c             numeric(4, 1),
  max_c             numeric(4, 1),

  constraint period_is_known check (period in ('morning', 'evening')),
  constraint temperature_is_plausible check (temperature_c between -50 and 60),
  constraint recorded_by_length check (char_length(recorded_by) <= 50),
  constraint correction_reason_length check (char_length(correction_reason) between 1 and 200),
  constraint correction_has_reason check ((corrects_id is null) = (correction_reason is null)),
  -- Two people cannot both correct the same reading.
  constraint corrected_once unique (corrects_id)
);

-- One original reading per section, morning and evening, each day.
-- Also makes looking up a day fast.
create unique index temperature_readings_one_per_check
  on public.temperature_readings (reading_date, section, period) where corrects_id is null;

create index temperature_readings_date on public.temperature_readings (reading_date);

create function public.prepare_temperature_reading()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  original public.temperature_readings;
begin
  new.created_at := now();
  new.recorded_by := nullif(btrim(regexp_replace(new.recorded_by, '\s+', ' ', 'g')), '');
  new.correction_reason := btrim(regexp_replace(new.correction_reason, '\s+', ' ', 'g'));

  if new.corrects_id is null then
    new.reading_date := public.shop_today();
    select l.min_c, l.max_c into new.min_c, new.max_c
      from public.temperature_limits l where l.section = new.section;
  else
    -- A correction always belongs to the same check as the original.
    select * into original from public.temperature_readings r where r.id = new.corrects_id;
    if not found then
      raise exception 'The reading to correct does not exist' using errcode = 'foreign_key_violation';
    end if;
    new.reading_date := original.reading_date;
    new.section := original.section;
    new.period := original.period;
    new.min_c := original.min_c;
    new.max_c := original.max_c;
  end if;

  return new;
end;
$$;

create trigger prepare_temperature_reading
  before insert on public.temperature_readings
  for each row execute function public.prepare_temperature_reading();

-- Records are permanent, even for someone using the Supabase dashboard.
create function public.keep_temperature_readings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Temperature readings are permanent. Add a correction instead.';
end;
$$;

create trigger keep_temperature_readings
  before update or delete or truncate on public.temperature_readings
  for each statement execute function public.keep_temperature_readings();

create function public.touch_temperature_limits()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_temperature_limits
  before update on public.temperature_limits
  for each row execute function public.touch_temperature_limits();

-- 3. Permissions. Date, time and stored limits are set by the database only.
revoke all on public.temperature_limits, public.temperature_readings from anon, authenticated;
grant select on public.temperature_limits, public.temperature_readings to authenticated;
grant update (min_c, max_c) on public.temperature_limits to authenticated;
grant insert (section, period, temperature_c, recorded_by, corrects_id, correction_reason)
  on public.temperature_readings to authenticated;

alter table public.temperature_limits enable row level security;
alter table public.temperature_readings enable row level security;

create policy "Shop members can view limits"
  on public.temperature_limits for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') in ('staff', 'owner'));

create policy "Owner can change limits"
  on public.temperature_limits for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'owner')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'owner');

create policy "Shop members can view readings"
  on public.temperature_readings for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') in ('staff', 'owner'));

-- Staff can add and correct today's readings. The owner can also correct past days.
create policy "Shop members can add readings"
  on public.temperature_readings for insert to authenticated
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'owner'
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'staff'
      and reading_date = (select public.shop_today())
    )
  );

-- 4. Live updates.
alter publication supabase_realtime add table public.temperature_limits, public.temperature_readings;
