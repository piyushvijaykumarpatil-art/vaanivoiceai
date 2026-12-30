-- VAANI AI — Imperial Edition Personal AI OS Schema
-- Extends existing study_materials & study_sessions with personal OS tables.

create extension if not exists "pgcrypto";

-- 0. Study Materials & Study Sessions (Isolated per authenticated user!)
create table if not exists public.study_materials (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  topic text,
  summary text,
  extracted_questions jsonb not null default '[]'::jsonb,
  raw_text text,
  file_type text not null default 'pdf',
  created_at timestamptz not null default now()
);
alter table public.study_materials
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;
create index if not exists idx_study_materials_user_created on public.study_materials (user_id, created_at desc);

create table if not exists public.study_sessions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  material_id text,
  mode text not null default 'quiz',
  weak_topics jsonb not null default '[]'::jsonb,
  score integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.study_sessions
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;
create index if not exists idx_study_sessions_user_updated on public.study_sessions (user_id, updated_at desc);

alter table public.study_materials enable row level security;
alter table public.study_sessions enable row level security;

drop policy if exists "Users manage own study_materials" on public.study_materials;
create policy "Users manage own study_materials" on public.study_materials
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own study_sessions" on public.study_sessions;
create policy "Users manage own study_sessions" on public.study_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 1. Brain Dump Items (Sorted into Do Today, Schedule Later, Waiting On, Park)
create table if not exists public.brain_dump_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  content text not null,
  bucket text not null default 'do_today' check (bucket in ('do_today', 'schedule_later', 'waiting_on', 'park')),
  due_date timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_brain_dump_bucket on public.brain_dump_items (bucket, completed);

-- 2. Receipt Vault
create table if not exists public.receipt_vault (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  merchant text not null,
  category text default 'general',
  amount numeric(12, 2),
  currency text default 'INR',
  purchase_date date,
  warranty_expiry date,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_receipt_vault_date on public.receipt_vault (purchase_date desc);

-- 3. Memory Graph (People, Projects, Deadlines, Preferences, Goals, Skills)
create table if not exists public.memory_graph (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  category text not null check (category in ('profile', 'conversation', 'project', 'preference', 'goal', 'relationship', 'procedure', 'knowledge')),
  entity_key text not null,
  entity_value text not null,
  relations jsonb not null default '[]'::jsonb,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists idx_memory_graph_category on public.memory_graph (category, entity_key);

-- 4. User Preferences
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  theme text not null default 'plum',
  default_language text not null default 'en',
  preferred_voice text not null default 'Aoede',
  auto_play_replies boolean not null default true,
  proactive_briefings boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 5. Projects & Tasks
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_tasks_project_status on public.tasks (project_id, status);

-- 6. Activity & Execution Audit Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  action_type text not null,
  mode_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_logs_created on public.activity_logs (created_at desc);

-- Enable Row Level Security across all tables
alter table public.brain_dump_items enable row level security;
alter table public.receipt_vault enable row level security;
alter table public.memory_graph enable row level security;
alter table public.user_preferences enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.activity_logs enable row level security;

-- RLS Policies: Authenticated users access only their own rows
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'brain_dump_items',
    'receipt_vault',
    'memory_graph',
    'user_preferences',
    'projects',
    'tasks',
    'activity_logs'
  ] loop
    execute format('drop policy if exists "Users manage own %1$s" on public.%1$s;', tbl);
    execute format(
      'create policy "Users manage own %1$s" on public.%1$s for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl
    );
  end loop;
end $$;
