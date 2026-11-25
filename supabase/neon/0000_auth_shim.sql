-- =============================================================================
-- Neon compatibility: minimal auth schema required by the existing migrations.
-- Applied BEFORE 0001_core_schema.sql.
-- =============================================================================

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Supabase exposes auth.uid(); the existing business functions depend on it.
-- Our server layer sets app.current_user_id for each request.
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('app.current_user_id', true), '')::uuid;
$$;
