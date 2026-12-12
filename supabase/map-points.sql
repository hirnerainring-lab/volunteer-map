-- Kartenpunkte ohne Anmeldung, Projektdetails nur nach der Anmeldung.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.projects enable row level security;
alter table public.volunteers enable row level security;

revoke select on table public.projects from anon;
revoke select on table public.volunteers from anon;

grant select (id, latitude, longitude) on table public.projects to anon;
grant select on table public.projects to authenticated;
grant select on table public.volunteers to authenticated;

drop policy if exists projects_select on public.projects;
drop policy if exists projects_select_anon on public.projects;
drop policy if exists projects_select_authenticated on public.projects;

create policy projects_select_anon
on public.projects
for select
to anon
using (true);

create policy projects_select_authenticated
on public.projects
for select
to authenticated
using (true);

drop policy if exists volunteers_select on public.volunteers;
drop policy if exists volunteers_select_authenticated on public.volunteers;

create policy volunteers_select_authenticated
on public.volunteers
for select
to authenticated
using (true);
