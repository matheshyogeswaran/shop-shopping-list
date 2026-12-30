-- Give every item a category. Existing items become 'Grocery'.
-- The same names are listed in src/lib/categories.ts; keep the two in step.

alter table public.shopping_items
  add column category text not null default 'Grocery'
  constraint category_is_known check (category in (
    'Grocery',
    'Drinks',
    'Alcohol',
    'Chocolate & Sweets',
    'Cigarettes, Vapes & Tobacco',
    'Other'
  ));

-- Who may add or edit which rows is still decided by the existing policies.
grant insert (category), update (category) on public.shopping_items to authenticated;
