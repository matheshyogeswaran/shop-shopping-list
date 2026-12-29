-- Run once, AFTER creating the two users in Authentication > Users.
-- If you used different emails, change them here too.

update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"shop_role": "staff"}'
where email = 'staff@shop.example';

update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"shop_role": "owner"}'
where email = 'owner@shop.example';

-- Check: this should list both users with their role.
select email, raw_app_meta_data ->> 'shop_role' as shop_role from auth.users;
