create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text,
  created_at timestamptz default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.users(id) on delete cascade,
  following_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.vibes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  video_url text not null,
  caption text,
  likes int default 0,
  views int default 0,
  created_at timestamptz default now()
);

create table if not exists public.likes (
  user_id uuid not null references public.users(id) on delete cascade,
  vibe_id uuid not null references public.vibes(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, vibe_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  vibe_id uuid not null references public.vibes(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  actor_id uuid references public.users(id) on delete set null,
  kind text not null,
  vibe_id uuid references public.vibes(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  video_url text not null,
  caption text,
  likes int default 0,
  views int default 0,
  created_at timestamptz default now()
);

insert into storage.buckets (id, name, public)
values ('vybego-video', 'vybego-video', true)
on conflict (id) do nothing;

drop policy if exists "public read" on storage.objects;
drop policy if exists "public insert" on storage.objects;
create policy "public read" on storage.objects for select using (bucket_id = 'vybego-video');
create policy "public insert" on storage.objects for insert with check (bucket_id = 'vybego-video');
