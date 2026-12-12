-- Meldungen, Sperren, ausgeblendete Inhalte und bestätigte Einsätze.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.projects
  add column if not exists hidden boolean not null default false;

alter table public.volunteers
  add column if not exists confirmed_at timestamptz,
  add column if not exists confirmed_by uuid references auth.users (id) on delete set null;

alter table public.project_reviews
  add column if not exists hidden boolean not null default false;

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('project', 'review', 'message', 'volunteer')),
  target_id uuid not null,
  reason text not null check (reason in ('false', 'abuse', 'spam', 'privacy', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create or replace function public.is_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'hirnerainring@gmail.com';
$$;

create or replace function public.confirm_volunteer_stay(volunteer uuid, confirmed boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.volunteers%rowtype;
  owner uuid;
  caller_org text;
begin
  select * into target from public.volunteers where id = volunteer;
  if not found then
    raise exception 'volunteer missing';
  end if;

  if target.user_id = auth.uid() or target.id = auth.uid() then
    raise exception 'own stay';
  end if;

  select created_by into owner from public.projects where id = target.project_id;
  caller_org := lower(btrim(coalesce(auth.jwt() -> 'user_metadata' ->> 'organization', '')));

  if owner is distinct from auth.uid()
     and not (
       owner is null
       and exists (
         select 1
         from public.volunteers member
         where member.project_id = target.project_id
           and (member.user_id = auth.uid() or member.id = auth.uid())
       )
     )
     and (
       caller_org = ''
       or caller_org <> lower(btrim(coalesce(target.organization, '')))
     ) then
    raise exception 'not allowed';
  end if;

  update public.volunteers
  set confirmed_at = case when confirmed then now() else null end,
      confirmed_by = case when confirmed then auth.uid() else null end
  where id = volunteer;
end;
$$;

create or replace function public.set_project_hidden(project uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_operator() then
    raise exception 'not allowed';
  end if;
  update public.projects set hidden = set_project_hidden.hidden where id = project;
end;
$$;

create or replace function public.set_review_hidden(review uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_operator() then
    raise exception 'not allowed';
  end if;
  update public.project_reviews set hidden = set_review_hidden.hidden where id = review;
end;
$$;

create or replace function public.chat_is_blocked(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_blocks
    where (blocker_id = auth.uid() and blocked_id = other)
       or (blocker_id = other and blocked_id = auth.uid())
  );
$$;

create or replace function public.enforce_chat_rate()
returns trigger
language plpgsql
as $$
begin
  if (
    select count(*)
    from public.chat_messages
    where sender_id = new.sender_id
      and created_at > now() - interval '1 minute'
  ) >= 8 then
    raise exception 'chat rate limited';
  end if;
  return new;
end;
$$;

drop trigger if exists chat_messages_rate on public.chat_messages;
create trigger chat_messages_rate
before insert on public.chat_messages
for each row execute function public.enforce_chat_rate();

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert
on public.chat_messages
for insert
to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1
    from public.chat_threads
    where chat_threads.id = chat_messages.thread_id
      and (chat_threads.user_a = auth.uid() or chat_threads.user_b = auth.uid())
      and not public.chat_is_blocked(
        case
          when chat_threads.user_a = auth.uid() then chat_threads.user_b
          else chat_threads.user_a
        end
      )
  )
);

create or replace function public.close_content_report(report uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_operator() then
    raise exception 'not allowed';
  end if;
  update public.content_reports set status = 'closed' where id = report;
end;
$$;

alter table public.content_reports enable row level security;
alter table public.user_blocks enable row level security;

revoke all on table public.content_reports from anon;
revoke all on table public.user_blocks from anon;
grant select, insert on table public.content_reports to authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;

drop policy if exists content_reports_insert on public.content_reports;
drop policy if exists content_reports_select on public.content_reports;
create policy content_reports_insert
on public.content_reports
for insert
to authenticated
with check (reporter_id = auth.uid());

create policy content_reports_select
on public.content_reports
for select
to authenticated
using (reporter_id = auth.uid() or public.is_operator());

drop policy if exists user_blocks_own on public.user_blocks;
create policy user_blocks_own
on public.user_blocks
for all
to authenticated
using (blocker_id = auth.uid())
with check (blocker_id = auth.uid());

drop policy if exists projects_select_anon on public.projects;
drop policy if exists projects_select_authenticated on public.projects;
create policy projects_select_anon
on public.projects
for select
to anon
using (hidden = false);

create policy projects_select_authenticated
on public.projects
for select
to authenticated
using (hidden = false or public.is_operator());

drop policy if exists project_reviews_select on public.project_reviews;
create policy project_reviews_select
on public.project_reviews
for select
to authenticated
using (hidden = false or public.is_operator());

drop policy if exists projects_update on public.projects;
create policy projects_update
on public.projects
for update
to authenticated
using (created_by = auth.uid() or public.is_operator())
with check (created_by = auth.uid() or public.is_operator());

revoke all on function public.is_operator() from public;
revoke all on function public.confirm_volunteer_stay(uuid, boolean) from public;
revoke all on function public.set_project_hidden(uuid, boolean) from public;
revoke all on function public.set_review_hidden(uuid, boolean) from public;
revoke all on function public.close_content_report(uuid) from public;
revoke all on function public.chat_is_blocked(uuid) from public;
grant execute on function public.is_operator() to authenticated;
grant execute on function public.confirm_volunteer_stay(uuid, boolean) to authenticated;
grant execute on function public.set_project_hidden(uuid, boolean) to authenticated;
grant execute on function public.set_review_hidden(uuid, boolean) to authenticated;
grant execute on function public.close_content_report(uuid) to authenticated;
grant execute on function public.chat_is_blocked(uuid) to authenticated;

notify pgrst, 'reload schema';
