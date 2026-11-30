-- Public Supabase Storage bucket for Fourza Media images with admin-only writes

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fourza-media',
  'fourza-media',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read fourza-media images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'fourza-media');

create policy "Admins can upload fourza-media images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'fourza-media'
    and exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can update fourza-media images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'fourza-media'
    and exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'fourza-media'
    and exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can delete fourza-media images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'fourza-media'
    and exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );
