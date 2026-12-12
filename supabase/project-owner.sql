-- Eigenes Projekt dem Konto zuordnen, das es angelegt hat.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.projects
  add column if not exists created_by uuid references auth.users (id) on delete set null;

grant select on table public.projects to authenticated;
