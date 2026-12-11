-- ============================================================================
-- Phase 4 Migration: Confirmation Document Versioning, Revocation & Signed QR
-- ============================================================================

-- 1. Extend appointment_confirmation_documents with REVOKED status & HMAC binding
alter table public.appointment_confirmation_documents
  drop constraint if exists appointment_confirmation_documents_generation_status_check;

alter table public.appointment_confirmation_documents
  add constraint appointment_confirmation_documents_generation_status_check
  check (generation_status in ('PENDING', 'GENERATED', 'FAILED', 'SUPERSEDED', 'REVOKED'));

alter table public.appointment_confirmation_documents
  add column if not exists revoked_at timestamptz,
  add column if not exists revocation_reason text,
  add column if not exists verification_token_id uuid,
  add column if not exists payload_hmac text;

-- 2. Extend appointment_verification_tokens for revocation history & encrypted QR URL recovery
alter table public.appointment_verification_tokens
  drop constraint if exists appointment_verification_tokens_appointment_id_key;

alter table public.appointment_verification_tokens
  add column if not exists token_status text not null default 'ACTIVE'
    check (token_status in ('ACTIVE', 'REVOKED', 'EXPIRED')),
  add column if not exists document_id uuid references public.appointment_confirmation_documents(id) on delete set null,
  add column if not exists payload_hmac text,
  add column if not exists encrypted_token text,
  add column if not exists revoked_at timestamptz,
  add column if not exists revocation_reason text;

-- Enforce only ONE ACTIVE verification token per appointment
create unique index if not exists idx_verification_tokens_one_active_per_appt
  on public.appointment_verification_tokens (appointment_id)
  where token_status = 'ACTIVE';

create index if not exists idx_verification_tokens_code
  on public.appointment_verification_tokens (verification_code);
