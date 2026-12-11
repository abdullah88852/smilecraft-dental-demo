-- ============================================================================
-- Migration 0009: Cryptographic Private Appointment Status Tracking Token Hash
-- Stores ONLY the SHA-256 hash of a server-generated 256-bit random token.
-- Completely separate from predictable booking_ref and QR verification tokens.
-- ============================================================================

alter table public.appointments
  add column if not exists status_tracking_token_hash text;

create unique index if not exists idx_appointments_status_tracking_token_hash
  on public.appointments (status_tracking_token_hash)
  where status_tracking_token_hash is not null;
