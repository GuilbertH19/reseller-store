-- 809 — explicit Data API privileges
-- Run once in Supabase SQL Editor.
-- These grants do not bypass Row Level Security. Existing RLS policies still decide which rows/actions are allowed.

grant usage on schema public to anon, authenticated, service_role;

-- The storefront must be able to read available products without sign-in.
grant select on table public.products to anon;
-- Signed-in customers can read products; admin writes remain controlled by the products admin RLS policies.
grant select, insert, update, delete on table public.products to authenticated;
grant select, insert, update, delete on table public.products to service_role;

-- Published drops are public; management remains admin-only through RLS.
grant select on table public.drops to anon;
grant select, insert, update, delete on table public.drops to authenticated;
grant select, insert, update, delete on table public.drops to service_role;

-- Customers can add newsletter / back-in-stock requests. RLS controls reads and deletes.
grant insert on table public.newsletter_signups to anon, authenticated;
grant select, delete on table public.newsletter_signups to authenticated;
grant select, insert, update, delete on table public.newsletter_signups to service_role;

grant insert on table public.back_in_stock_requests to anon, authenticated;
grant select on table public.back_in_stock_requests to authenticated;
grant select, insert, update, delete on table public.back_in_stock_requests to service_role;

-- Customer profile reads are restricted to the signed-in owner/admin by RLS.
grant select on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;
grant execute on function public.is_admin() to authenticated;

-- Private customer data: the existing RLS policies scope each user to their own rows.
grant select, insert, update, delete on table public.wishlists to authenticated;
grant select, insert, update, delete on table public.wishlists to service_role;

grant select on table public.orders to authenticated;
grant select, insert, update, delete on table public.orders to service_role;

grant select on table public.order_items to authenticated;
grant select, insert, update, delete on table public.order_items to service_role;

grant select on table public.welcome_coupons to authenticated;
grant select, insert, update, delete on table public.welcome_coupons to service_role;

-- Verify anonymous product read privilege:
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'products'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;
