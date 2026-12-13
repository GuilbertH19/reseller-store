-- 809 — Supabase starter schema
-- Run this once in Supabase SQL Editor. Never expose a service_role key in frontend files.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'phone',''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null,
  category text not null check (category in ('Streetwear','Luxury','Sneakers / Shoes')),
  type text not null,
  color text,
  sizes text[] not null default '{}',
  price numeric(10,2) not null check (price >= 0),
  cost numeric(10,2) check (cost is null or cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  description text,
  size_chart jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.drops (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  release_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.back_in_stock_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  email text not null,
  size text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  order_number text not null unique,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending',
  tracking_number text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);

create index if not exists products_category_idx on public.products(category);
create index if not exists products_brand_idx on public.products(brand);
create index if not exists products_available_idx on public.products(available);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists drops_release_idx on public.drops(release_at);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.drops enable row level security;
alter table public.newsletter_signups enable row level security;
alter table public.back_in_stock_requests enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Profiles view own" on public.profiles;
create policy "Profiles view own" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "Products public available" on public.products;
create policy "Products public available" on public.products for select to anon, authenticated using (available = true);
drop policy if exists "Products admin view all" on public.products;
create policy "Products admin view all" on public.products for select to authenticated using (public.is_admin());
drop policy if exists "Products admin insert" on public.products;
create policy "Products admin insert" on public.products for insert to authenticated with check (public.is_admin());
drop policy if exists "Products admin update" on public.products;
create policy "Products admin update" on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Products admin delete" on public.products;
create policy "Products admin delete" on public.products for delete to authenticated using (public.is_admin());

drop policy if exists "Wishlists owner read" on public.wishlists;
create policy "Wishlists owner read" on public.wishlists for select to authenticated using (user_id = auth.uid());
drop policy if exists "Wishlists owner add" on public.wishlists;
create policy "Wishlists owner add" on public.wishlists for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Wishlists owner delete" on public.wishlists;
create policy "Wishlists owner delete" on public.wishlists for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Drops public published" on public.drops;
create policy "Drops public published" on public.drops for select to anon, authenticated using (published = true);
drop policy if exists "Drops admin read all" on public.drops;
create policy "Drops admin read all" on public.drops for select to authenticated using (public.is_admin());
drop policy if exists "Drops admin insert" on public.drops;
create policy "Drops admin insert" on public.drops for insert to authenticated with check (public.is_admin());
drop policy if exists "Drops admin update" on public.drops;
create policy "Drops admin update" on public.drops for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Drops admin delete" on public.drops;
create policy "Drops admin delete" on public.drops for delete to authenticated using (public.is_admin());

drop policy if exists "Newsletter public signup" on public.newsletter_signups;
create policy "Newsletter public signup" on public.newsletter_signups for insert to anon, authenticated with check (length(email) between 5 and 254 and position('@' in email) > 1);
drop policy if exists "Newsletter admin read" on public.newsletter_signups;
create policy "Newsletter admin read" on public.newsletter_signups for select to authenticated using (public.is_admin());
drop policy if exists "Newsletter admin delete" on public.newsletter_signups;
create policy "Newsletter admin delete" on public.newsletter_signups for delete to authenticated using (public.is_admin());

drop policy if exists "Back in stock public request" on public.back_in_stock_requests;
create policy "Back in stock public request" on public.back_in_stock_requests for insert to anon, authenticated with check (length(email) between 5 and 254 and position('@' in email) > 1);
drop policy if exists "Back in stock admin read" on public.back_in_stock_requests;
create policy "Back in stock admin read" on public.back_in_stock_requests for select to authenticated using (public.is_admin());

drop policy if exists "Orders owner read" on public.orders;
create policy "Orders owner read" on public.orders for select to authenticated using (user_id = auth.uid());
drop policy if exists "Orders admin read" on public.orders;
create policy "Orders admin read" on public.orders for select to authenticated using (public.is_admin());
-- Intentionally no public INSERT/UPDATE policies for orders or order_items.
-- Real checkout must be created server-side after payment verification.

drop policy if exists "Order items owner read" on public.order_items;
create policy "Order items owner read" on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()) or public.is_admin());

-- Product image storage: public read, authenticated admin writes.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Product images public read" on storage.objects;
create policy "Product images public read" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "Product images admin insert" on storage.objects;
create policy "Product images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "Product images admin update" on storage.objects;
create policy "Product images admin update" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_admin()) with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "Product images admin delete" on storage.objects;
create policy "Product images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- After you create your own account, promote only that account in the SQL editor:
-- update public.profiles set role = 'admin' where email = 'YOUR_ACCOUNT_EMAIL';


-- 809 welcome discount: one unique 10% code per verified account.
create table if not exists public.welcome_coupons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  coupon_code text not null unique,
  discount_percent smallint not null default 10 check (discount_percent = 10),
  created_at timestamptz not null default now(),
  email_sent_at timestamptz,
  resend_email_id text,
  redeemed_at timestamptz
);
alter table public.welcome_coupons enable row level security;
drop policy if exists "Welcome coupon owner read" on public.welcome_coupons;
create policy "Welcome coupon owner read" on public.welcome_coupons
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "Welcome coupon admin read" on public.welcome_coupons;
create policy "Welcome coupon admin read" on public.welcome_coupons
  for select to authenticated using (public.is_admin());
-- No public write policies: only the server-side Edge Function can issue coupons.

-- Data API privileges. GRANT controls API reachability; RLS policies above still control rows/actions.
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.products to anon;
grant select, insert, update, delete on table public.products to authenticated, service_role;

grant select on table public.drops to anon;
grant select, insert, update, delete on table public.drops to authenticated, service_role;

grant insert on table public.newsletter_signups to anon, authenticated;
grant select, delete on table public.newsletter_signups to authenticated;
grant select, insert, update, delete on table public.newsletter_signups to service_role;

grant insert on table public.back_in_stock_requests to anon, authenticated;
grant select on table public.back_in_stock_requests to authenticated;
grant select, insert, update, delete on table public.back_in_stock_requests to service_role;

grant select on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;
grant execute on function public.is_admin() to authenticated;

grant select, insert, update, delete on table public.wishlists to authenticated, service_role;

grant select on table public.orders to authenticated;
grant select, insert, update, delete on table public.orders to service_role;

grant select on table public.order_items to authenticated;
grant select, insert, update, delete on table public.order_items to service_role;

grant select on table public.welcome_coupons to authenticated;
grant select, insert, update, delete on table public.welcome_coupons to service_role;
