-- AUTO LEGEND booking - Supabase setup
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Free tier is enough. No server rent needed.

create extension if not exists pgcrypto;

-- 1) Bookings table ----------------------------------------------------
create table if not exists public.bookings (
  id              uuid primary key default gen_random_uuid(),
  reference       text unique not null,
  customer_name   text not null,
  phone           text not null,
  vehicle_brand   text,
  vehicle_model   text,
  vehicle_year    text,
  plate_number    text,
  preferred_date  date,
  preferred_time  text,
  services        text[] not null default '{}',
  work_details    text,
  photo_urls      text[] not null default '{}',
  status          text not null default 'new'
                  check (status in ('new','called','confirmed','done','cancelled')),
  request_type    text not null default 'new_work' check (request_type in ('new_work','warranty_claim')),
  complaint       text,
  bill_photo_urls text[] not null default '{}',
  created_at      timestamptz not null default now()
);

-- if you already ran an older version of this file, add the new columns:
alter table public.bookings add column if not exists request_type text not null default 'new_work';
alter table public.bookings add column if not exists complaint text;
alter table public.bookings add column if not exists bill_photo_urls text[] not null default '{}';

-- 2) Row Level Security -------------------------------------------------
-- Visitors (anon) can ONLY insert a booking. Only the signed-in admin
-- (authenticated) can read / update / delete bookings.
alter table public.bookings enable row level security;

drop policy if exists "Anyone can send a booking" on public.bookings;
create policy "Anyone can send a booking"
  on public.bookings for insert to anon
  with check (true);

drop policy if exists "Admin can view bookings" on public.bookings;
create policy "Admin can view bookings"
  on public.bookings for select to authenticated
  using (true);

drop policy if exists "Admin can update bookings" on public.bookings;
create policy "Admin can update bookings"
  on public.bookings for update to authenticated
  using (true) with check (true);

drop policy if exists "Admin can delete bookings" on public.bookings;
create policy "Admin can delete bookings"
  on public.bookings for delete to authenticated
  using (true);

-- 3) Photo storage bucket ----------------------------------------------
insert into storage.buckets (id, name, public)
values ('vehicle-photos', 'vehicle-photos', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can upload vehicle photos" on storage.objects;
create policy "Anyone can upload vehicle photos"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'vehicle-photos');

drop policy if exists "Vehicle photos are viewable" on storage.objects;
create policy "Vehicle photos are viewable"
  on storage.objects for select to public
  using (bucket_id = 'vehicle-photos');
