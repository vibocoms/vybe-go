-- Run this in the new Vybe Go Supabase SQL Editor.
-- These policies contain no app-specific user, email, username, or UUID values.

alter table public.users enable row level security;

drop policy if exists "users signup insert" on public.users;
create policy "users signup insert"
on public.users for insert
to anon, authenticated
with check (true);

drop policy if exists "users own update" on public.users;
create policy "users own update"
on public.users for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "users own read" on public.users;
create policy "users own read"
on public.users for select
to authenticated
using (id = auth.uid());

alter table public.videos enable row level security;

drop policy if exists "videos public read" on public.videos;
create policy "videos public read"
on public.videos for select
to anon, authenticated
using (true);

drop policy if exists "videos authenticated insert own" on public.videos;
create policy "videos authenticated insert own"
on public.videos for insert
to authenticated
with check (user_id = auth.uid());
