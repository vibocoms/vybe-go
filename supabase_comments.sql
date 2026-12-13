-- Existing public.comments table: video_id, user_id, text, created_at.
-- This script does not create or replace the table.

grant usage on schema public to anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert on public.comments to authenticated;

drop policy if exists "Anyone can read comments" on public.comments;
drop policy if exists "Authenticated users can add comments" on public.comments;
create policy "Anyone can read comments" on public.comments
  for select
  using (true);
create policy "Authenticated users can add comments" on public.comments
  for insert to authenticated
  with check (auth.uid() = user_id);
