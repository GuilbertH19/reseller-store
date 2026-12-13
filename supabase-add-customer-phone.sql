-- 809 — add customer phone field
-- Run this once in Supabase SQL Editor after the original supabase-schema.sql.

alter table public.profiles
  add column if not exists phone text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
$$;
