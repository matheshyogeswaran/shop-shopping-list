-- Let staff and the owner correct the name of an item.

grant update (item_name) on public.shopping_items to authenticated;

-- Staff can change pending items only, and the item must still be pending
-- afterwards, so they still cannot mark anything as purchased.
-- The owner is already covered by the existing update policy.
create policy "Staff can edit pending items"
  on public.shopping_items for update to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'staff' and not is_purchased
  )
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'shop_role') = 'staff' and not is_purchased
  );
