-- ============================================================================
-- SmileCraft Dental Studio - Strict Row Level Security (RLS) & RBAC Helpers
-- Zero public read access to patient or appointment tables.
-- ============================================================================

create or replace function public.current_staff_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.clinic_staff
  where auth_user_id = auth.uid()
    and is_active = true
  limit 1;
$$;

create or replace function public.current_staff_record()
returns table (id uuid, role text, linked_dentist_id text)
language sql
stable
security definer
set search_path = public
as $$
  select id, role, linked_dentist_id
  from public.clinic_staff
  where auth_user_id = auth.uid()
    and is_active = true
  limit 1;
$$;

create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.clinic_staff
    where auth_user_id = auth.uid() and is_active = true
  );
$$;

-- Enable RLS on ALL tables
alter table public.patients enable row level security;
alter table public.dentists enable row level security;
alter table public.clinic_staff enable row level security;
alter table public.dentist_schedules enable row level security;
alter table public.dentist_schedule_exceptions enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_status_history enable row level security;
alter table public.appointment_verification_tokens enable row level security;
alter table public.appointment_confirmation_documents enable row level security;
alter table public.communication_consent_records enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.notification_delivery_logs enable row level security;
alter table public.follow_up_schedules enable row level security;
alter table public.payment_records enable row level security;
alter table public.clinic_configuration enable row level security;
alter table public.approved_faq_knowledge_base enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Public read only for non-PII website catalog tables (active dentists, schedules, published FAQs)
drop policy if exists "public_read_active_dentists" on public.dentists;
create policy "public_read_active_dentists"
  on public.dentists for select
  using (is_active = true or public.is_active_staff());

drop policy if exists "public_read_dentist_schedules" on public.dentist_schedules;
create policy "public_read_dentist_schedules"
  on public.dentist_schedules for select
  using (true);

drop policy if exists "public_read_schedule_exceptions" on public.dentist_schedule_exceptions;
create policy "public_read_schedule_exceptions"
  on public.dentist_schedule_exceptions for select
  using (true);

drop policy if exists "public_read_published_faqs" on public.approved_faq_knowledge_base;
create policy "public_read_published_faqs"
  on public.approved_faq_knowledge_base for select
  using (is_published = true or public.is_active_staff());

-- Staff self-read and Owner/Admin staff management (NO public signup!)
drop policy if exists "staff_read_own_or_admin" on public.clinic_staff;
create policy "staff_read_own_or_admin"
  on public.clinic_staff for select
  using (
    auth_user_id = auth.uid()
    or public.current_staff_role() in ('owner', 'administrator')
  );

drop policy if exists "owner_admin_manage_staff" on public.clinic_staff;
create policy "owner_admin_manage_staff"
  on public.clinic_staff for all
  using (public.current_staff_role() in ('owner', 'administrator'))
  with check (public.current_staff_role() in ('owner', 'administrator'));

-- Active clinic staff policies for protected operational tables
-- Patients
drop policy if exists "staff_select_patients" on public.patients;
create policy "staff_select_patients"
  on public.patients for select
  using (public.is_active_staff());

drop policy if exists "staff_manage_patients" on public.patients;
create policy "staff_manage_patients"
  on public.patients for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- Appointments: Dentists can read assigned appointments; Owner/Admin/Receptionist read & manage all
drop policy if exists "staff_read_appointments" on public.appointments;
create policy "staff_read_appointments"
  on public.appointments for select
  using (
    public.current_staff_role() in ('owner', 'administrator', 'receptionist')
    or (
      public.current_staff_role() = 'dentist'
      and assigned_dentist_id = (select linked_dentist_id from public.current_staff_record())
    )
  );

drop policy if exists "staff_manage_appointments" on public.appointments;
create policy "staff_manage_appointments"
  on public.appointments for all
  using (
    public.current_staff_role() in ('owner', 'administrator', 'receptionist', 'dentist')
  )
  with check (
    public.current_staff_role() in ('owner', 'administrator', 'receptionist', 'dentist')
  );

-- Dentists & Schedules (Owner & Admin write; all active staff read)
drop policy if exists "owner_admin_write_dentists" on public.dentists;
create policy "owner_admin_write_dentists"
  on public.dentists for all
  using (public.current_staff_role() in ('owner', 'administrator'))
  with check (public.current_staff_role() in ('owner', 'administrator'));

drop policy if exists "staff_manage_schedules" on public.dentist_schedules;
create policy "staff_manage_schedules"
  on public.dentist_schedules for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

drop policy if exists "staff_manage_exceptions" on public.dentist_schedule_exceptions;
create policy "staff_manage_exceptions"
  on public.dentist_schedule_exceptions for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- History, Verification Tokens, Confirmation Docs, Consents, Notifications, Follow-ups
drop policy if exists "staff_access_history" on public.appointment_status_history;
create policy "staff_access_history"
  on public.appointment_status_history for all
  using (public.is_active_staff())
  with check (public.is_active_staff());

drop policy if exists "staff_access_verification_tokens" on public.appointment_verification_tokens;
create policy "staff_access_verification_tokens"
  on public.appointment_verification_tokens for all
  using (public.is_active_staff())
  with check (public.is_active_staff());

drop policy if exists "staff_access_confirmation_docs" on public.appointment_confirmation_documents;
create policy "staff_access_confirmation_docs"
  on public.appointment_confirmation_documents for all
  using (public.is_active_staff())
  with check (public.is_active_staff());

drop policy if exists "staff_read_consents" on public.communication_consent_records;
create policy "staff_read_consents"
  on public.communication_consent_records for select
  using (public.is_active_staff());

drop policy if exists "staff_access_notification_jobs" on public.notification_jobs;
create policy "staff_access_notification_jobs"
  on public.notification_jobs for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

drop policy if exists "staff_access_notification_logs" on public.notification_delivery_logs;
create policy "staff_access_notification_logs"
  on public.notification_delivery_logs for select
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

drop policy if exists "staff_access_follow_ups" on public.follow_up_schedules;
create policy "staff_access_follow_ups"
  on public.follow_up_schedules for all
  using (public.is_active_staff())
  with check (public.is_active_staff());

-- Payment records: Owner, Admin, Receptionist only
drop policy if exists "staff_manage_payments" on public.payment_records;
create policy "staff_manage_payments"
  on public.payment_records for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- Clinic Configuration: Owner & Admin manage; all active staff read
drop policy if exists "staff_read_clinic_config" on public.clinic_configuration;
create policy "staff_read_clinic_config"
  on public.clinic_configuration for select
  using (public.is_active_staff());

drop policy if exists "owner_admin_update_clinic_config" on public.clinic_configuration;
create policy "owner_admin_update_clinic_config"
  on public.clinic_configuration for all
  using (public.current_staff_role() in ('owner', 'administrator'))
  with check (public.current_staff_role() in ('owner', 'administrator'));

-- Audit Logs: Owner & Admin read; server inserts
drop policy if exists "owner_admin_read_audit_logs" on public.admin_audit_logs;
create policy "owner_admin_read_audit_logs"
  on public.admin_audit_logs for select
  using (public.current_staff_role() in ('owner', 'administrator'));
