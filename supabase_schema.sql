-- ============================================================
-- 👑 VAANI AI VOICE COMPANION — SUPABASE DATABASE SCHEMA
-- Compatible with PostgreSQL & Supabase SQL Editor
-- ============================================================

-- 1. Enable UUID extension
create extension if not exists "uuid-ossp";

-- 2. Sessions Table (Conversation Histories & Transcripts)
create table if not exists public.sessions (
  id text primary key,
  title text not null,
  started_at text default now()::text,
  ended_at text,
  duration_seconds integer default 0,
  language text default 'en',
  personality text default 'friendly',
  messages jsonb not null default '[]'::jsonb,
  message_count integer default 0,
  created_at timestamp with time zone default now()
);

-- 3. Long-Term Memories Table
create table if not exists public.memories (
  id text primary key,
  content text not null,
  category text default 'preference',
  created_at text default now()::text,
  updated_at text default now()::text
);

-- 4. User Settings Table
create table if not exists public.settings (
  id text primary key default 'default_user',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default now()
);

-- 5. User Feedback Table
create table if not exists public.feedbacks (
  id text primary key,
  rating integer not null check (rating >= 1 and rating <= 5),
  category text default 'general',
  comments text default '',
  user_name text default 'Anonymous Sovereign User',
  created_at text default now()::text
);

-- 6. Custom Knowledge Base Table
create table if not exists public.knowledge (
  id text primary key,
  title text not null,
  keywords text[] default '{}',
  summary text not null,
  category text default 'custom',
  language text default 'en',
  created_at text default now()::text
);

-- 7. Enable Row Level Security (RLS)
alter table public.sessions enable row level security;
alter table public.memories enable row level security;
alter table public.settings enable row level security;
alter table public.feedbacks enable row level security;
alter table public.knowledge enable row level security;

-- 8. Create Public Policies (Full Read/Write Access with Anon Public Key)
drop policy if exists "Public sessions access" on public.sessions;
create policy "Public sessions access" on public.sessions for all using (true) with check (true);

drop policy if exists "Public memories access" on public.memories;
create policy "Public memories access" on public.memories for all using (true) with check (true);

drop policy if exists "Public settings access" on public.settings;
create policy "Public settings access" on public.settings for all using (true) with check (true);

drop policy if exists "Public feedbacks access" on public.feedbacks;
create policy "Public feedbacks access" on public.feedbacks for all using (true) with check (true);

drop policy if exists "Public knowledge access" on public.knowledge;
create policy "Public knowledge access" on public.knowledge for all using (true) with check (true);
