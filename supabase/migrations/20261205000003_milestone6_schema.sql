-- Milestone 6: Application Tracker + Cover Letters

create table public.applications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  job_id         uuid references public.jobs(id) on delete set null,
  generation_id  uuid references public.generations(id) on delete set null,
  company        text not null,
  role           text not null,
  status         text not null check (status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'ghosted')) default 'saved',
  applied_on     date,
  next_action_on date,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index applications_user_id_idx on public.applications(user_id);
create index applications_user_status_idx on public.applications(user_id, status);

alter table public.applications enable row level security;

create policy "applications_select_own" on public.applications
  for select using (user_id = auth.uid());
create policy "applications_insert_own" on public.applications
  for insert with check (user_id = auth.uid());
create policy "applications_update_own" on public.applications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "applications_delete_own" on public.applications
  for delete using (user_id = auth.uid());

create table public.cover_letters (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  generation_id    uuid not null references public.generations(id) on delete cascade,
  company          text not null,
  role             text not null,
  draft            jsonb not null,
  unresolved_count int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index cover_letters_user_id_idx on public.cover_letters(user_id);

alter table public.cover_letters enable row level security;

create policy "cover_letters_select_own" on public.cover_letters
  for select using (user_id = auth.uid());
create policy "cover_letters_insert_own" on public.cover_letters
  for insert with check (user_id = auth.uid());
create policy "cover_letters_update_own" on public.cover_letters
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "cover_letters_delete_own" on public.cover_letters
  for delete using (user_id = auth.uid());
