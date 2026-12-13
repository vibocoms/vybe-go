-- Vybe Go comments: run this in the new Supabase SQL editor.
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid references public.videos(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  text text,
  created_at timestamptz default now()
);

alter table public.comments add column if not exists video_id uuid references public.videos(id) on delete cascade;
alter table public.comments add column if not exists text text;
alter table public.comments enable row level security;

drop policy if exists "Anyone can read comments" on public.comments;
drop policy if exists "Authenticated users can add comments" on public.comments;
create policy "Anyone can read comments" on public.comments for select using (true);
create policy "Authenticated users can add comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
