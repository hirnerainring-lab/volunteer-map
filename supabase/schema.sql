-- Volunteer Map schema, grants, and RLS.
-- Run once in the Supabase SQL Editor (Dashboard → SQL).

create extension if not exists "pgcrypto";

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  description text not null default '',
  city_or_region text not null default '',
  country text not null default '',
  latitude double precision not null,
  longitude double precision not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists title text;
alter table public.projects add column if not exists category text not null default '';
alter table public.projects add column if not exists description text not null default '';
alter table public.projects add column if not exists city_or_region text not null default '';
alter table public.projects add column if not exists country text not null default '';
alter table public.projects add column if not exists latitude double precision;
alter table public.projects add column if not exists longitude double precision;
alter table public.projects add column if not exists created_by uuid;
alter table public.projects add column if not exists created_at timestamptz not null default now();

create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null,
  status text not null default 'active',
  start_date date,
  end_date date
);

alter table public.volunteers add column if not exists project_id uuid;
alter table public.volunteers add column if not exists user_id uuid;
alter table public.volunteers add column if not exists full_name text;
alter table public.volunteers add column if not exists status text not null default 'active';
alter table public.volunteers add column if not exists start_date date;
alter table public.volunteers add column if not exists end_date date;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  status text not null default 'active',
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

grant usage on schema public to anon, authenticated;
grant select on table public.projects, public.volunteers, public.profiles to anon, authenticated;
grant insert, update, delete on table public.projects, public.volunteers, public.profiles to authenticated;

alter table public.projects enable row level security;
alter table public.volunteers enable row level security;
alter table public.profiles enable row level security;

drop policy if exists projects_select on public.projects;
drop policy if exists projects_insert on public.projects;
drop policy if exists projects_update on public.projects;
drop policy if exists volunteers_select on public.volunteers;
drop policy if exists volunteers_insert on public.volunteers;
drop policy if exists volunteers_update on public.volunteers;
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_insert on public.profiles;
drop policy if exists profiles_update on public.profiles;

create policy projects_select on public.projects
  for select to anon, authenticated using (true);
create policy projects_insert on public.projects
  for insert to authenticated with check (true);
create policy projects_update on public.projects
  for update to authenticated using (true);

create policy volunteers_select on public.volunteers
  for select to anon, authenticated using (true);
create policy volunteers_insert on public.volunteers
  for insert to authenticated with check (true);
create policy volunteers_update on public.volunteers
  for update to authenticated using (true);

create policy profiles_select on public.profiles
  for select to anon, authenticated using (true);
create policy profiles_insert on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy profiles_update on public.profiles
  for update to authenticated using (auth.uid() = id);

insert into public.projects (title, category, description, city_or_region, country, latitude, longitude)
select
  'Gemeinschaftsgarten Accra',
  'Umwelt',
  'Urban gardening und Workshops mit lokalen Schulen.',
  'Accra',
  'Ghana',
  5.6037,
  -0.1870
where not exists (select 1 from public.projects limit 1);
