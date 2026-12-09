create table if not exists videos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid,
  video_url text not null,
  caption text,
  views int default 0,
  likes int default 0,
  created_at timestamp default now()
);

insert into storage.buckets (id, name, public)
values ('vybego-video', 'vybego-video', true)
on conflict (id) do nothing;

create policy "Public upload" on storage.objects for insert with check (bucket_id = 'vybego-video');
create policy "Public view" on storage.objects for select using (bucket_id = 'vybego-video');
create policy "Public delete" on storage.objects for delete using (bucket_id = 'vybego-video');
