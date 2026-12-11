-- ============================================================================
-- Migration 0007: Schema, Table, Sequence & Function Grants for Supabase Roles
-- Preserves 100% of Row Level Security (RLS) policies & RBAC rules.
-- Fixes PostgreSQL 42501 ("permission denied for table clinic_staff") when
-- tables in schema `public` were created without role-level GRANT privileges.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- 1. Server-only service_role (used strictly inside Next.js API routes & SSR auth checks)
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- 2. Authenticated clinic staff sessions (rows remain strictly filtered by RLS policies)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- 3. Anonymous public visitors (least-privilege SELECT ONLY on public non-PII catalog tables)
grant select on
  public.dentists,
  public.dentist_schedules,
  public.dentist_schedule_exceptions,
  public.approved_faq_knowledge_base
to anon;

-- 4. Ensure future tables/sequences created in schema `public` inherit service_role grants
alter default privileges in schema public
  grant all on tables to postgres, service_role;

alter default privileges in schema public
  grant all on sequences to postgres, service_role;
