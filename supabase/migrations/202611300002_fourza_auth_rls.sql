-- Supabase Auth + Protected Admin Routes RLS Migration
-- Enforces admin-only access via public.fourza_admin_users (never trusts user_metadata).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. Authorized admin allowlist linked to Supabase Auth (auth.users)
create table if not exists public.fourza_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.fourza_admin_users enable row level security;

revoke all on public.fourza_admin_users from anon, authenticated;
grant select on public.fourza_admin_users to authenticated;
grant all on public.fourza_admin_users to service_role;

create policy "Admins can view own admin record"
  on public.fourza_admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Private trigger to safely promote ONLY the very first signed-up account when 0 admins exist.
-- Once the first admin is registered, no subsequent signup can gain admin privileges automatically.
create or replace function private.promote_first_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(74829104);
  if not exists (select 1 from public.fourza_admin_users) then
    insert into public.fourza_admin_users (user_id, email)
    values (new.id, lower(coalesce(new.email, '')))
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function private.promote_first_admin() from public, anon, authenticated;

create trigger on_auth_user_created_promote_first_admin
  after insert on auth.users
  for each row execute function private.promote_first_admin();

-- 2. public.fourza_site_content: Public read for live site, admin-only write
grant select on public.fourza_site_content to anon, authenticated;
grant insert, update, delete on public.fourza_site_content to authenticated;

create policy "Public can read site content"
  on public.fourza_site_content
  for select
  to anon, authenticated
  using (true);

create policy "Admins can insert site content"
  on public.fourza_site_content
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can update site content"
  on public.fourza_site_content
  for update
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can delete site content"
  on public.fourza_site_content
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

-- 3. public.enquiries: Public can submit new enquiries; admins can read, update, delete
grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;

create policy "Public can submit new enquiries"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (
    status = 'NEW'
    and email_status = 'PENDING'
    and char_length(trim(full_name)) >= 2
    and char_length(trim(email)) >= 5
    and char_length(trim(message)) >= 10
  );

create policy "Admins can view enquiries"
  on public.enquiries
  for select
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can update enquiries"
  on public.enquiries
  for update
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can delete enquiries"
  on public.enquiries
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

-- 4. public.fourza_settings: Admin-only read and write (keeps recipient_email private)
grant select, insert, update on public.fourza_settings to authenticated;

create policy "Admins can view settings"
  on public.fourza_settings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can insert settings"
  on public.fourza_settings
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );

create policy "Admins can update settings"
  on public.fourza_settings
  for update
  to authenticated
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
  );
