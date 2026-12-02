-- Role-Based Access Control: Super Admin + Content Editor Logins
-- public.fourza_admin_users remains permanently locked to Super Admin (sanjayraga1610vino@gmail.com).
-- public.fourza_content_editors stores Content Editor accounts created & managed strictly by Super Admin.

alter table public.fourza_admin_users
  add column if not exists role text not null default 'editor',
  add column if not exists active boolean not null default true,
  add column if not exists full_name text not null default '',
  add column if not exists created_by uuid references auth.users(id) on delete set null;

update public.fourza_admin_users
set
  role = 'super_admin',
  active = true,
  full_name = case when trim(coalesce(full_name, '')) = '' then 'Sanjay Ragavendra' else full_name end
where lower(email) = 'sanjayraga1610vino@gmail.com';

-- 1. Dedicated Content Editors table
create table if not exists public.fourza_content_editors (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (lower(email) <> 'sanjayraga1610vino@gmail.com'),
  full_name text not null default '',
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_fourza_content_editors_active
  on public.fourza_content_editors (active);

alter table public.fourza_content_editors enable row level security;

revoke all on public.fourza_content_editors from anon, authenticated;
grant select on public.fourza_content_editors to authenticated;
grant all on public.fourza_content_editors to service_role;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'fourza_content_editors'
      and policyname = 'Editors can view own editor record'
  ) then
    create policy "Editors can view own editor record"
      on public.fourza_content_editors
      for select
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end $$;

-- 2. Database-level Founders lock trigger on public.fourza_site_content
create or replace function private.protect_founders_for_editors()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_uid uuid;
  caller_is_super_admin boolean;
  old_founders_containers jsonb;
  new_other_containers jsonb;
begin
  caller_uid := (select auth.uid());

  if caller_uid is null then
    return new;
  end if;

  select exists (
    select 1
    from public.fourza_admin_users
    where user_id = caller_uid
  ) into caller_is_super_admin;

  if caller_is_super_admin then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.content ? 'founders' then
    new.content := jsonb_set(coalesce(new.content, '{}'::jsonb), '{founders}', old.content->'founders', true);
  else
    new.content := coalesce(new.content, '{}'::jsonb) - 'founders';
  end if;

  if tg_op = 'UPDATE' and jsonb_typeof(old.content->'customContainers') = 'array' then
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    into old_founders_containers
    from jsonb_array_elements(old.content->'customContainers') as elem
    where elem->>'placement' = 'founders-bottom';
  else
    old_founders_containers := '[]'::jsonb;
  end if;

  if jsonb_typeof(new.content->'customContainers') = 'array' then
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    into new_other_containers
    from jsonb_array_elements(new.content->'customContainers') as elem
    where coalesce(elem->>'placement', '') <> 'founders-bottom';

    new.content := jsonb_set(
      new.content,
      '{customContainers}',
      new_other_containers || old_founders_containers,
      true
    );
  end if;

  return new;
end;
$$;

revoke execute on function private.protect_founders_for_editors() from public, anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'trg_protect_founders_for_editors'
      and tgrelid = 'public.fourza_site_content'::regclass
  ) then
    create trigger trg_protect_founders_for_editors
      before insert or update on public.fourza_site_content
      for each row execute function private.protect_founders_for_editors();
  end if;
end $$;

-- 3. Allow active Content Editors to INSERT/UPDATE public.fourza_site_content (DELETE stays Super Admin only)
alter policy "Admins can insert site content"
  on public.fourza_site_content
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.fourza_content_editors
      where user_id = (select auth.uid())
        and active = true
    )
  );

alter policy "Admins can update site content"
  on public.fourza_site_content
  using (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.fourza_content_editors
      where user_id = (select auth.uid())
        and active = true
    )
  )
  with check (
    exists (
      select 1 from public.fourza_admin_users
      where user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.fourza_content_editors
      where user_id = (select auth.uid())
        and active = true
    )
  );

-- 4. Storage RLS: Super Admin has all folders; active Editors can write all folders except 'founders/'
alter policy "Admins can upload fourza-media images"
  on storage.objects
  with check (
    bucket_id = 'fourza-media'
    and (
      exists (
        select 1 from public.fourza_admin_users
        where user_id = (select auth.uid())
      )
      or (
        coalesce((storage.foldername(name))[1], '') <> 'founders'
        and exists (
          select 1 from public.fourza_content_editors
          where user_id = (select auth.uid())
            and active = true
        )
      )
    )
  );

alter policy "Admins can update fourza-media images"
  on storage.objects
  using (
    bucket_id = 'fourza-media'
    and (
      exists (
        select 1 from public.fourza_admin_users
        where user_id = (select auth.uid())
      )
      or (
        coalesce((storage.foldername(name))[1], '') <> 'founders'
        and exists (
          select 1 from public.fourza_content_editors
          where user_id = (select auth.uid())
            and active = true
        )
      )
    )
  )
  with check (
    bucket_id = 'fourza-media'
    and (
      exists (
        select 1 from public.fourza_admin_users
        where user_id = (select auth.uid())
      )
      or (
        coalesce((storage.foldername(name))[1], '') <> 'founders'
        and exists (
          select 1 from public.fourza_content_editors
          where user_id = (select auth.uid())
            and active = true
        )
      )
    )
  );

alter policy "Admins can delete fourza-media images"
  on storage.objects
  using (
    bucket_id = 'fourza-media'
    and (
      exists (
        select 1 from public.fourza_admin_users
        where user_id = (select auth.uid())
      )
      or (
        coalesce((storage.foldername(name))[1], '') <> 'founders'
        and exists (
          select 1 from public.fourza_content_editors
          where user_id = (select auth.uid())
            and active = true
        )
      )
    )
  );
