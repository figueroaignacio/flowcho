-- One row for each focus session, the same shape the browser keeps.
create table public.sessions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- When it started, in ms. The browser already uses it as the identity of a session.
  started_at bigint not null check (started_at > 0),
  mode text not null check (mode in ('deep', 'creative', 'light')),
  seconds integer not null check (seconds between 60 and 604800),
  pauses integer not null default 0 check (pauses >= 0),
  -- What was playing when it ended. Null when it was not recorded.
  sound jsonb check (pg_column_size(sound) < 1024),
  primary key (user_id, started_at)
);

alter table public.sessions enable row level security;

revoke all on public.sessions from anon, authenticated;
grant select, insert, update, delete on public.sessions to authenticated;

create policy "People see their own sessions" on public.sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "People add their own sessions" on public.sessions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "People change their own sessions" on public.sessions
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "People erase their own sessions" on public.sessions
  for delete to authenticated using ((select auth.uid()) = user_id);
