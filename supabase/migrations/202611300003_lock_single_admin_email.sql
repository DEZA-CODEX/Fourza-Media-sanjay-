-- Lock admin allowlist and notification recipient exclusively to sanjayraga1610vino@gmail.com

alter table public.fourza_admin_users
  add constraint fourza_admin_users_allowed_email_check
  check (lower(email) = 'sanjayraga1610vino@gmail.com');

create or replace function private.promote_first_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'sanjayraga1610vino@gmail.com' then
    insert into public.fourza_admin_users (user_id, email)
    values (new.id, 'sanjayraga1610vino@gmail.com')
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function private.promote_first_admin() from public, anon, authenticated;
