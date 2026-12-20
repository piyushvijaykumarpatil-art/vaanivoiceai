-- ============================================================
-- VAANI STUDY MEMORY — SUPABASE MIGRATION SQL
-- Run this script in your Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Saved Study Materials (Analyzed PDFs, notes & exam papers)
create table if not exists public.study_materials (
  id text primary key,
  title text not null,
  topic text not null default 'General Study',
  summary text not null default '',
  extracted_questions jsonb not null default '[]'::jsonb,
  raw_text text not null default '',
  created_at timestamp with time zone not null default now()
);

create index if not exists idx_study_materials_created_at
  on public.study_materials (created_at desc);

create index if not exists idx_study_materials_topic
  on public.study_materials (topic);

-- 2. Study Sessions (Voice quiz scores, weak topics, mode progress)
create table if not exists public.study_sessions (
  id text primary key,
  material_id text references public.study_materials(id) on delete set null,
  mode text not null check (mode in ('explain', 'quiz', 'audio_qa')),
  weak_topics jsonb not null default '[]'::jsonb,
  score integer not null default 0,
  updated_at timestamp with time zone not null default now()
);

create index if not exists idx_study_sessions_material_id
  on public.study_sessions (material_id);

create index if not exists idx_study_sessions_updated_at
  on public.study_sessions (updated_at desc);

-- 3. Enable Row Level Security (RLS)
alter table public.study_materials enable row level security;
alter table public.study_sessions enable row level security;

-- 4. Public policies (matches existing Vaani anon-key setup)
-- Note: Restrict with auth.uid() when user authentication is added.
drop policy if exists "Public study_materials access" on public.study_materials;
create policy "Public study_materials access"
  on public.study_materials
  for all
  using (true)
  with check (true);

drop policy if exists "Public study_sessions access" on public.study_sessions;
create policy "Public study_sessions access"
  on public.study_sessions
  for all
  using (true)
  with check (true);
