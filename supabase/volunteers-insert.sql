-- Eintragen als Freiwillige:r erlauben.
-- Im Supabase SQL Editor einmal ausführen.

grant select on table public.volunteers to anon, authenticated;
grant insert on table public.volunteers to authenticated;

alter table public.volunteers enable row level security;

drop policy if exists volunteers_select on public.volunteers;
drop policy if exists volunteers_insert on public.volunteers;

create policy volunteers_select on public.volunteers
  for select to anon, authenticated using (true);

create policy volunteers_insert on public.volunteers
  for insert to authenticated with check (true);
