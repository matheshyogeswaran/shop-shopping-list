-- Shared shop shopping list: table, constraints, security and realtime.

create table public.shopping_items (
  id           uuid primary key default gen_random_uuid(),
  item_name    text not null,
  added_by     text,
  created_at   timestamptz not null default now(),
  is_purchased boolean not null default false,
  purchased_at timestamptz,

  constraint item_name_length check (char_length(item_name) between 1 and 100),
  constraint added_by_length check (char_length(added_by) <= 50),
  -- purchased_at is set exactly when the item is purchased.
  constraint purchased_at_matches_status check (is_purchased = (purchased_at is not null))
);

-- Only one pending item per name, ignoring case. Bought items can be added again.
create unique index shopping_items_unique_pending
  on public.shopping_items (lower(item_name)) where not is_purchased;

create index shopping_items_pending_newest
  on public.shopping_items (created_at desc) where not is_purchased;

create index shopping_items_purchased_newest
  on public.shopping_items (purchased_at desc) where is_purchased;

-- Tidy text, and let the server (not the phone's clock) set purchased_at.
create function public.prepare_shopping_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.item_name := btrim(regexp_replace(new.item_name, '\s+', ' ', 'g'));
  new.added_by := nullif(btrim(regexp_replace(new.added_by, '\s+', ' ', 'g')), '');

  if not new.is_purchased then
    new.purchased_at := null;
  elsif tg_op = 'INSERT' or not old.is_purchased then
    new.purchased_at := now();
  end if;

  return new;
end;
$$;

create trigger prepare_shopping_item
  before insert or update on public.shopping_items
  for each row execute function public.prepare_shopping_item();

-- Column permissions: the app can only write these fields. No deletes.
revoke all on public.shopping_items from anon, authenticated;
grant select on public.shopping_items to authenticated;
grant insert (item_name, added_by) on public.shopping_items to authenticated;
grant update (is_purchased) on public.shopping_items to authenticated;

-- Row Level Security. The role lives in app_metadata, which users cannot edit,
-- so an account without a role (e.g. a stranger who signs up) has no access.
alter table public.shopping_items enable row level security;

create policy "Shop members can view items"
  on public.shopping_items for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') in ('staff', 'owner'));

create policy "Shop members can add items"
  on public.shopping_items for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') in ('staff', 'owner'));

create policy "Owner can mark items purchased or pending"
  on public.shopping_items for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'owner')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'owner');

-- Send changes to connected phones (still filtered by the policies above).
alter publication supabase_realtime add table public.shopping_items;
