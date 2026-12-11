-- ============================================================================
-- Phase 7 Migration: Pay-at-Clinic Payment Management, Receipts & Audit History
-- NOTE: Online payment / Razorpay is NOT enabled.
-- ============================================================================

-- 1. Optional Clinic-Configured Consultation Fee (nullable until admin configures it)
alter table public.clinic_configuration
  add column if not exists configured_consultation_fee numeric(10, 2)
    check (configured_consultation_fee is null or configured_consultation_fee >= 0);

-- 2. Extend payment_records for Cash, UPI, Card, Other + Receipt # & Audit Reasons
alter table public.payment_records
  drop constraint if exists payment_records_payment_method_check;

alter table public.payment_records
  add constraint payment_records_payment_method_check
  check (payment_method is null or payment_method in ('Cash', 'UPI', 'Card', 'Other'));

alter table public.payment_records
  add column if not exists receipt_number text,
  add column if not exists adjustment_reason text;

create unique index if not exists idx_payment_records_receipt_number
  on public.payment_records (receipt_number)
  where receipt_number is not null;

-- 3. Immutable Payment History & Authorised Adjustment Ledger (Strict RLS)
create table if not exists public.payment_history_logs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payment_records(id) on delete cascade,
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  action_type text not null check (
    action_type in (
      'CREATED',
      'PAYMENT_RECORDED',
      'PARTIAL_PAYMENT',
      'REFUND_RECORDED',
      'AUTHORISED_ADJUSTMENT'
    )
  ),
  previous_total_amount numeric(10, 2),
  new_total_amount numeric(10, 2),
  previous_amount_paid numeric(10, 2),
  new_amount_paid numeric(10, 2),
  previous_status text,
  new_status text not null,
  payment_method text,
  receipt_number text,
  reason text,
  recorded_by uuid references public.clinic_staff(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_history_logs_payment
  on public.payment_history_logs (payment_id, created_at desc);

create index if not exists idx_payment_history_logs_created
  on public.payment_history_logs (created_at desc);

alter table public.payment_history_logs enable row level security;

drop policy if exists "staff_read_payment_history" on public.payment_history_logs;
create policy "staff_read_payment_history"
  on public.payment_history_logs for select
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));
