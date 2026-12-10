-- ResumeBoost Supabase Schema
-- Run this script in your Supabase project's SQL Editor.
-- Data is only stored when a logged-in user explicitly saves.

-- 1. Tables

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz default now()
);

create table if not exists public.saved_analyses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade not null,
  title text,
  target_role text,
  score int,
  result jsonb,
  created_at timestamptz default now()
);

create table if not exists public.saved_resumes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text,
  data jsonb,
  updated_at timestamptz default now()
);

-- Indexes for per-user queries
create index if not exists saved_analyses_user_id_idx on public.saved_analyses (user_id);
create index if not exists saved_resumes_user_id_idx on public.saved_resumes (user_id);

-- 2. Auto-create a profiles row on user signup

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Row Level Security (RLS)

alter table public.profiles enable row level security;
alter table public.saved_analyses enable row level security;
alter table public.saved_resumes enable row level security;

-- profiles policies (id = auth.uid())
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Users can delete their own profile" on public.profiles;
create policy "Users can delete their own profile"
  on public.profiles
  for delete
  to authenticated
  using (id = auth.uid());

-- saved_analyses policies (user_id = auth.uid())
drop policy if exists "Users can view their own saved analyses" on public.saved_analyses;
create policy "Users can view their own saved analyses"
  on public.saved_analyses
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own saved analyses" on public.saved_analyses;
create policy "Users can insert their own saved analyses"
  on public.saved_analyses
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own saved analyses" on public.saved_analyses;
create policy "Users can update their own saved analyses"
  on public.saved_analyses
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can delete their own saved analyses" on public.saved_analyses;
create policy "Users can delete their own saved analyses"
  on public.saved_analyses
  for delete
  to authenticated
  using (user_id = auth.uid());

-- saved_resumes policies (user_id = auth.uid())
drop policy if exists "Users can view their own saved resumes" on public.saved_resumes;
create policy "Users can view their own saved resumes"
  on public.saved_resumes
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own saved resumes" on public.saved_resumes;
create policy "Users can insert their own saved resumes"
  on public.saved_resumes
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own saved resumes" on public.saved_resumes;
create policy "Users can update their own saved resumes"
  on public.saved_resumes
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can delete their own saved resumes" on public.saved_resumes;
create policy "Users can delete their own saved resumes"
  on public.saved_resumes
  for delete
  to authenticated
  using (user_id = auth.uid());
