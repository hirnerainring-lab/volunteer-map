-- Mehrere Einsatzstellen pro Person, jeweils mit eigenem Zeitraum.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.volunteers
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

update public.volunteers
set user_id = id
where user_id is null
  and exists (
    select 1
    from auth.users
    where auth.users.id = volunteers.id
  );

alter table public.volunteers drop constraint if exists volunteers_id_fkey;

alter table public.volunteers alter column id set default gen_random_uuid();

create unique index if not exists volunteers_user_project_uidx
  on public.volunteers (user_id, project_id)
  where user_id is not null;

grant select on table public.volunteers to authenticated;
grant insert, update, delete on table public.volunteers to authenticated;

drop policy if exists volunteers_insert on public.volunteers;
drop policy if exists "Users can insert own volunteer profile" on public.volunteers;
drop policy if exists volunteers_insert_own on public.volunteers;
create policy volunteers_insert_own
on public.volunteers
for insert
to authenticated
with check (auth.uid() = user_id or auth.uid() = id);

drop policy if exists volunteers_update on public.volunteers;
drop policy if exists "Users can update own volunteer profile" on public.volunteers;
drop policy if exists volunteers_update_own on public.volunteers;
create policy volunteers_update_own
on public.volunteers
for update
to authenticated
using (auth.uid() = user_id or auth.uid() = id)
with check (auth.uid() = user_id or auth.uid() = id);

drop policy if exists volunteers_delete_own on public.volunteers;
create policy volunteers_delete_own
on public.volunteers
for delete
to authenticated
using (auth.uid() = user_id or auth.uid() = id);

drop policy if exists project_reviews_insert on public.project_reviews;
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
      and (volunteers.user_id = auth.uid() or volunteers.id = auth.uid())
  )
);
