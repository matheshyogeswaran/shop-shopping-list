-- Add the 'Crisps' category. Existing items are not changed.

alter table public.shopping_items
  drop constraint category_is_known,
  add constraint category_is_known check (category in (
    'Grocery',
    'Drinks',
    'Alcohol',
    'Chocolate & Sweets',
    'Crisps',
    'Cigarettes, Vapes & Tobacco',
    'Other'
  ));
