-- Interner Chat und Push-Abos.
-- Im Supabase SQL Editor einmal ausführen.

create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.push_subscriptions enable row level security;

revoke all on table public.chat_threads from anon;
revoke all on table public.chat_messages from anon;
revoke all on table public.push_subscriptions from anon;

grant select, insert, delete on table public.chat_threads to authenticated;
grant select, insert, update, delete on table public.chat_messages to authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;

drop policy if exists chat_threads_select on public.chat_threads;
drop policy if exists chat_threads_insert on public.chat_threads;
drop policy if exists chat_threads_delete on public.chat_threads;
drop policy if exists chat_messages_select on public.chat_messages;
drop policy if exists chat_messages_insert on public.chat_messages;
drop policy if exists chat_messages_update on public.chat_messages;
drop policy if exists chat_messages_delete on public.chat_messages;
drop policy if exists push_subscriptions_own on public.push_subscriptions;

create policy chat_threads_select
on public.chat_threads
for select
to authenticated
using (auth.uid() = user_a or auth.uid() = user_b);

create policy chat_threads_insert
on public.chat_threads
for insert
to authenticated
with check (auth.uid() = user_a or auth.uid() = user_b);

create policy chat_threads_delete
on public.chat_threads
for delete
to authenticated
using (auth.uid() = user_a or auth.uid() = user_b);

create policy chat_messages_select
on public.chat_messages
for select
to authenticated
using (
  exists (
    select 1
    from public.chat_threads
    where chat_threads.id = chat_messages.thread_id
      and (chat_threads.user_a = auth.uid() or chat_threads.user_b = auth.uid())
  )
);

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
  )
);

create policy chat_messages_update
on public.chat_messages
for update
to authenticated
using (
  sender_id <> auth.uid()
  and exists (
    select 1
    from public.chat_threads
    where chat_threads.id = chat_messages.thread_id
      and (chat_threads.user_a = auth.uid() or chat_threads.user_b = auth.uid())
  )
)
with check (
  sender_id <> auth.uid()
  and exists (
    select 1
    from public.chat_threads
    where chat_threads.id = chat_messages.thread_id
      and (chat_threads.user_a = auth.uid() or chat_threads.user_b = auth.uid())
  )
);

create policy chat_messages_delete
on public.chat_messages
for delete
to authenticated
using (sender_id = auth.uid());

create policy push_subscriptions_own
on public.push_subscriptions
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.chat_recipient_subscriptions(recipient uuid)
returns table (endpoint text, p256dh text, auth text)
language sql
security definer
set search_path = public
as $$
  select subscriptions.endpoint, subscriptions.p256dh, subscriptions.auth
  from public.push_subscriptions as subscriptions
  where subscriptions.user_id = recipient
    and exists (
      select 1
      from public.chat_threads
      where (
        chat_threads.user_a = auth.uid() and chat_threads.user_b = recipient
      ) or (
        chat_threads.user_b = auth.uid() and chat_threads.user_a = recipient
      )
    );
$$;

revoke all on function public.chat_recipient_subscriptions(uuid) from public;
grant execute on function public.chat_recipient_subscriptions(uuid) to authenticated;
