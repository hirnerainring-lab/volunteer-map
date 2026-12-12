-- Öffentliche Kontaktangaben nur nach Einwilligung.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.volunteers add column if not exists phone text;
alter table public.volunteers add column if not exists organization text;
alter table public.volunteers add column if not exists contact_public boolean not null default false;

grant select on table public.volunteers to anon, authenticated;
grant insert, update on table public.volunteers to authenticated;

alter table public.volunteers enable row level security;

drop policy if exists volunteers_select on public.volunteers;
drop policy if exists volunteers_insert on public.volunteers;
drop policy if exists volunteers_update on public.volunteers;

create policy volunteers_select on public.volunteers
  for select to anon, authenticated using (true);

create policy volunteers_insert on public.volunteers
  for insert to authenticated with check (auth.uid() = id);

create policy volunteers_update on public.volunteers
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
