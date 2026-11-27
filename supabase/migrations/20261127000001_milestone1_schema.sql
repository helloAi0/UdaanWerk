-- Milestone 1: Core schema, indexes, and Row Level Security for UdaanWerk

create extension if not exists pgcrypto;

-- 1. profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  headline text,
  region_mode text check (region_mode in ('us_uk', 'india_corporate', 'india_campus', 'eu')),
  locale text not null default 'en-US',
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete_own" on public.profiles
  for delete using (id = auth.uid());

-- 2. master_profiles (JSON Resume shape)
create table public.master_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.master_profiles enable row level security;

create policy "master_profiles_select_own" on public.master_profiles
  for select using (user_id = auth.uid());
create policy "master_profiles_insert_own" on public.master_profiles
  for insert with check (user_id = auth.uid());
create policy "master_profiles_update_own" on public.master_profiles
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "master_profiles_delete_own" on public.master_profiles
  for delete using (user_id = auth.uid());

-- 3. sources
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('github', 'linkedin_pdf', 'credential', 'achievement', 'manual')),
  label text,
  payload jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index sources_user_id_idx on public.sources(user_id);

alter table public.sources enable row level security;

create policy "sources_select_own" on public.sources
  for select using (user_id = auth.uid());
create policy "sources_insert_own" on public.sources
  for insert with check (user_id = auth.uid());
create policy "sources_update_own" on public.sources
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sources_delete_own" on public.sources
  for delete using (user_id = auth.uid());

-- 4. credentials
create table public.credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  name text not null,
  issuer text,
  issued_on date,
  expires_on date,
  credential_url text,
  verification_status text not null check (verification_status in ('unverified', 'self_attested', 'verified')) default 'unverified',
  created_at timestamptz not null default now()
);

create index credentials_user_id_idx on public.credentials(user_id);

alter table public.credentials enable row level security;

create policy "credentials_select_own" on public.credentials
  for select using (user_id = auth.uid());
create policy "credentials_insert_own" on public.credentials
  for insert with check (user_id = auth.uid());
create policy "credentials_update_own" on public.credentials
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "credentials_delete_own" on public.credentials
  for delete using (user_id = auth.uid());

-- 5. achievements
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  occurred_on date,
  raw_text text not null,
  tags text[],
  evidence_source_id uuid references public.sources(id) on delete set null,
  created_at timestamptz not null default now()
);

create index achievements_user_id_idx on public.achievements(user_id);

alter table public.achievements enable row level security;

create policy "achievements_select_own" on public.achievements
  for select using (user_id = auth.uid());
create policy "achievements_insert_own" on public.achievements
  for insert with check (user_id = auth.uid());
create policy "achievements_update_own" on public.achievements
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "achievements_delete_own" on public.achievements
  for delete using (user_id = auth.uid());

-- 6. jobs
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  company text,
  jd_text text not null,
  locale text,
  parsed jsonb,
  created_at timestamptz not null default now()
);

create index jobs_user_id_idx on public.jobs(user_id);

alter table public.jobs enable row level security;

create policy "jobs_select_own" on public.jobs
  for select using (user_id = auth.uid());
create policy "jobs_insert_own" on public.jobs
  for insert with check (user_id = auth.uid());
create policy "jobs_update_own" on public.jobs
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "jobs_delete_own" on public.jobs
  for delete using (user_id = auth.uid());

-- 7. generations
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  template_id text,
  status text not null check (status in ('queued', 'running', 'needs_retry', 'complete', 'failed')),
  score int,
  draft jsonb,
  provenance jsonb,
  model text,
  token_usage jsonb,
  created_at timestamptz not null default now()
);

create index generations_user_id_idx on public.generations(user_id);
create index generations_user_id_created_at_idx on public.generations(user_id, created_at desc);

alter table public.generations enable row level security;

create policy "generations_select_own" on public.generations
  for select using (user_id = auth.uid());
create policy "generations_insert_own" on public.generations
  for insert with check (user_id = auth.uid());
create policy "generations_update_own" on public.generations
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "generations_delete_own" on public.generations
  for delete using (user_id = auth.uid());

-- 8. api_keys
-- INTENTIONAL: api_keys has RLS enabled and NO policies at all.
-- Browser/authenticated clients cannot select, insert, update, or delete any row.
-- Access is restricted exclusively to server-side code using the Supabase service-role key.
create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('gemini', 'openai', 'anthropic')),
  encrypted_key bytea not null,
  key_last4 text,
  status text not null check (status in ('active', 'invalid', 'revoked')) default 'active',
  created_at timestamptz not null default now()
);

create index api_keys_user_id_idx on public.api_keys(user_id);

alter table public.api_keys enable row level security;

-- 9. analytics_events
-- Must never contain user_id, free text from a resume, employer names, or any user-supplied string.
-- Insert-only from the server (via service-role client) after a generation completes.
create table public.analytics_events (
  id bigserial primary key,
  template_id text,
  role_family text,
  region_mode text,
  score_bucket text,
  retry_reason text,
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;

-- Auto-create profile and master_profile rows when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;

  insert into public.master_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
