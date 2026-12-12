-- Lese- und Schreibrechte für die bestehende Tabelle projects.
-- Im Supabase SQL Editor einmal ausführen.

grant select on table public.projects, public.volunteers to anon, authenticated;
grant insert on table public.projects, public.volunteers to authenticated;

alter table public.projects enable row level security;
alter table public.volunteers enable row level security;

drop policy if exists projects_select on public.projects;
drop policy if exists projects_insert on public.projects;
create policy projects_select on public.projects
  for select to anon, authenticated using (true);
create policy projects_insert on public.projects
  for insert to authenticated with check (true);

drop policy if exists volunteers_select on public.volunteers;
drop policy if exists volunteers_insert on public.volunteers;
create policy volunteers_select on public.volunteers
  for select to anon, authenticated using (true);
create policy volunteers_insert on public.volunteers
  for insert to authenticated with check (true);
