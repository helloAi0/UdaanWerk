-- Milestone 2: GitHub token cache, LinkedIn upload tracking, Resume picks

-- github_tokens: service-role only, no RLS policies (same pattern as api_keys)
-- INTENTIONAL: encrypted_token is AES-GCM-256 encrypted server-side.
-- Browser clients can never read this table.
create table public.github_tokens (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  encrypted_token  bytea not null,
  scopes           text,
  github_login     text,
  github_node_id   text,
  fetched_at       timestamptz,
  cache_expires_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.github_tokens enable row level security;
-- INTENTIONAL: no policies. Service-role only. Anon and authenticated roles are denied.

-- linkedin_uploads: tracks Storage object + parse state before user confirms
create table public.linkedin_uploads (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  parse_state  text not null check (parse_state in ('pending','parsed','low_confidence','confirmed','failed')),
  parsed_json  jsonb,
  confidence   numeric(4,3),
  expires_at   timestamptz not null default (now() + interval '30 days'),
  created_at   timestamptz not null default now()
);
create index linkedin_uploads_user_id_idx on public.linkedin_uploads(user_id);
alter table public.linkedin_uploads enable row level security;
create policy "linkedin_uploads_own" on public.linkedin_uploads
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- resume_picks: credential vault subset (max 5 per user enforced in app layer)
create table public.resume_picks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  credential_id uuid not null references public.credentials(id) on delete cascade,
  created_at    timestamptz not null default now(),
  unique(user_id, credential_id)
);
create index resume_picks_user_id_idx on public.resume_picks(user_id);
alter table public.resume_picks enable row level security;
create policy "resume_picks_own" on public.resume_picks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
