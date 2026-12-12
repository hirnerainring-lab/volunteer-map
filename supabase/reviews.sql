-- Eintragung zurücknehmen und Einsatzstellen bewerten.
-- Im Supabase SQL Editor einmal ausführen.

grant delete on table public.volunteers to authenticated;

drop policy if exists volunteers_delete_own on public.volunteers;
create policy volunteers_delete_own
on public.volunteers
for delete
to authenticated
using (auth.uid() = id);

create table if not exists public.project_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 0 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, user_id)
);

alter table public.project_reviews enable row level security;

revoke all on table public.project_reviews from anon;
grant select, insert, update, delete on table public.project_reviews to authenticated;

drop policy if exists project_reviews_select on public.project_reviews;
drop policy if exists project_reviews_insert on public.project_reviews;
drop policy if exists project_reviews_update on public.project_reviews;
drop policy if exists project_reviews_delete on public.project_reviews;

create policy project_reviews_select
on public.project_reviews
for select
to authenticated
using (true);

create policy project_reviews_insert
on public.project_reviews
for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.volunteers
    where volunteers.project_id = project_reviews.project_id
      and volunteers.id = auth.uid()
  )
);

create policy project_reviews_update
on public.project_reviews
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy project_reviews_delete
on public.project_reviews
for delete
to authenticated
using (auth.uid() = user_id);
