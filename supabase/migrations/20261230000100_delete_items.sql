-- Let staff and the owner delete pending items.
-- Purchased items cannot be deleted from the app, so the history stays complete.

grant delete on public.shopping_items to authenticated;

create policy "Shop members can delete pending items"
  on public.shopping_items for delete to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'shop_role') in ('staff', 'owner')
    and not is_purchased
  );
