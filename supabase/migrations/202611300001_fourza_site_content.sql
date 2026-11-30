create table if not exists public.fourza_site_content (
  id integer primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.fourza_site_content enable row level security;

revoke all on public.fourza_site_content from anon, authenticated;
grant all on public.fourza_site_content to service_role;
