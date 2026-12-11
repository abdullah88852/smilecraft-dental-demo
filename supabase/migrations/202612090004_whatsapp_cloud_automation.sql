-- ============================================================================
-- Phase 5 Migration: Official WhatsApp Business Cloud API, Webhooks & Follow-Ups
-- ============================================================================

-- 1. Enforce ONLY 60-minute reminder lead time (remove any 30-min option)
update public.clinic_configuration
set reminder_lead_minutes = 60
where reminder_lead_minutes <> 60;

alter table public.clinic_configuration
  drop constraint if exists clinic_configuration_reminder_lead_chk;

alter table public.clinic_configuration
  add constraint clinic_configuration_reminder_lead_chk
  check (reminder_lead_minutes = 60);

alter table public.clinic_configuration
  add column if not exists whatsapp_template_confirmation text not null default 'appointment_confirmed_pdf_v1',
  add column if not exists whatsapp_template_reminder text not null default 'appointment_reminder_60m_v1',
  add column if not exists whatsapp_template_reschedule text not null default 'appointment_rescheduled_v1',
  add column if not exists whatsapp_template_cancelled text not null default 'appointment_cancelled_v1',
  add column if not exists whatsapp_template_followup text not null default 'post_visit_followup_v1';

-- 2. Extend notification_jobs for idempotent dedupe keys, Cloud API wamid & PDF tracking
alter table public.notification_jobs
  add column if not exists dedupe_key text,
  add column if not exists provider_message_id text,
  add column if not exists media_id text,
  add column if not exists document_id uuid references public.appointment_confirmation_documents(id) on delete set null,
  add column if not exists pdf_attached boolean not null default false,
  add column if not exists consent_verified boolean not null default false,
  add column if not exists next_retry_at timestamptz;

create unique index if not exists idx_notification_jobs_dedupe_key
  on public.notification_jobs (dedupe_key)
  where dedupe_key is not null;

create index if not exists idx_notification_jobs_provider_wamid
  on public.notification_jobs (provider_message_id)
  where provider_message_id is not null;

-- 3. Extend notification_delivery_logs for idempotent webhook processing & PDF tracking
alter table public.notification_delivery_logs
  add column if not exists webhook_event_id text,
  add column if not exists event_direction text not null default 'OUTBOUND'
    check (event_direction in ('OUTBOUND', 'INBOUND', 'STATUS_WEBHOOK')),
  add column if not exists raw_status text,
  add column if not exists pdf_attached boolean not null default false;

create unique index if not exists idx_delivery_logs_webhook_event_id
  on public.notification_delivery_logs (webhook_event_id)
  where webhook_event_id is not null;

-- 4. Incoming & Status Webhook Audit Table (Strict RLS)
create table if not exists public.whatsapp_webhook_events (
  id uuid primary key default gen_random_uuid(),
  webhook_key text not null unique,
  event_type text not null check (event_type in ('status', 'inbound_message')),
  from_e164 text,
  provider_message_id text,
  status_value text,
  message_body text,
  signature_verified boolean not null default false,
  processed_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
);

alter table public.whatsapp_webhook_events enable row level security;

drop policy if exists "staff_read_whatsapp_webhooks" on public.whatsapp_webhook_events;
create policy "staff_read_whatsapp_webhooks"
  on public.whatsapp_webhook_events for select
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- 5. Extend follow_up_schedules with approved template name, preview message & job link
alter table public.follow_up_schedules
  add column if not exists template_name text not null default 'post_visit_followup_v1',
  add column if not exists message_preview text,
  add column if not exists notification_job_id uuid references public.notification_jobs(id) on delete set null;
