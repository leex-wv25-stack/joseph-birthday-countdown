-- Replace OWNER_EMAIL with the email used for your Supabase Auth account.
-- Run this once in the Supabase SQL Editor to enable photo and music uploads.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'birthday-media',
  'birthday-media',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can view birthday media" on storage.objects;
create policy "public can view birthday media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'birthday-media');

drop policy if exists "owner uploads birthday media" on storage.objects;
create policy "owner uploads birthday media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] in ('portrait', 'gallery', 'music', 'hero', 'radio')
    and (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );

drop policy if exists "owner updates birthday media" on storage.objects;
create policy "owner updates birthday media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'birthday-media'
    and (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  )
  with check (
    bucket_id = 'birthday-media'
    and (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );

drop policy if exists "owner deletes birthday media" on storage.objects;
create policy "owner deletes birthday media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'birthday-media'
    and (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'birthday-selfies',
  'birthday-selfies',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can view birthday selfies" on storage.objects;
create policy "public can view birthday selfies"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'birthday-selfies');

drop policy if exists "visitors can upload birthday selfies" on storage.objects;
create policy "visitors can upload birthday selfies"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'birthday-selfies'
    and (storage.foldername(name))[1] = 'uploads'
  );
