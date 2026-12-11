-- ============================================================================
-- SmileCraft Dental Studio - Phase 3 PostgreSQL Schema (Asia/Kolkata Ready)
-- NOTE: No prescription or medical-record tables are included by design.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at auto-maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Patients (Minimal non-medical demographic & guardian profile)
-- ----------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  age smallint not null check (age between 1 and 115),
  gender text not null check (gender in ('Male', 'Female', 'Other', 'Prefer not to say')),
  mobile_e164 text not null check (mobile_e164 ~ '^\+91[6-9][0-9]{9}$'),
  email text,
  is_minor boolean generated always as (age < 18) stored,
  guardian_name text,
  guardian_verified boolean not null default false,
  preferred_language text not null default 'English',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint patients_minor_guardian_chk check (
    age >= 18 or (guardian_name is not null and char_length(trim(guardian_name)) >= 2)
  )
);

create unique index if not exists idx_patients_mobile_lower_name
  on public.patients (mobile_e164, lower(full_name));

create index if not exists idx_patients_mobile
  on public.patients (mobile_e164);

drop trigger if exists trg_patients_updated_at on public.patients;
create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Dentists
-- ----------------------------------------------------------------------------
create table if not exists public.dentists (
  id text primary key,
  slug text not null unique,
  full_name text not null,
  specialisation text not null,
  qualification_summary text not null default 'Pending Clinic Onboarding Verification',
  bio text not null default '',
  photo_url text,
  languages text[] not null default array['English'],
  is_active boolean not null default true,
  accepting_requests boolean not null default true,
  default_slot_minutes smallint not null default 30 check (default_slot_minutes between 10 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_dentists_updated_at on public.dentists;
create trigger trg_dentists_updated_at
  before update on public.dentists
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Clinic Staff & Role-Based Access Control (RBAC)
-- ----------------------------------------------------------------------------
create table if not exists public.clinic_staff (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('owner', 'administrator', 'receptionist', 'dentist')),
  linked_dentist_id text references public.dentists(id) on delete set null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clinic_staff_auth_user
  on public.clinic_staff (auth_user_id);

drop trigger if exists trg_clinic_staff_updated_at on public.clinic_staff;
create trigger trg_clinic_staff_updated_at
  before update on public.clinic_staff
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Dentist Schedules (Weekly Working Hours & Date Exceptions / Blocked Slots)
-- ----------------------------------------------------------------------------
create table if not exists public.dentist_schedules (
  id uuid primary key default gen_random_uuid(),
  dentist_id text not null references public.dentists(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  is_working_day boolean not null default true,
  start_time_ist time not null default '09:30:00',
  end_time_ist time not null default '20:00:00',
  break_start_ist time,
  break_end_ist time,
  updated_at timestamptz not null default now(),
  unique (dentist_id, day_of_week),
  constraint dentist_schedules_hours_chk check (end_time_ist > start_time_ist)
);

create table if not exists public.dentist_schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  dentist_id text references public.dentists(id) on delete cascade,
  exception_date date not null,
  exception_type text not null check (exception_type in ('holiday', 'blocked_slot', 'custom_hours')),
  start_time_ist time,
  end_time_ist time,
  reason text,
  created_by uuid references public.clinic_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint exception_slot_times_chk check (
    exception_type = 'holiday' or (start_time_ist is not null and end_time_ist is not null and end_time_ist > start_time_ist)
  )
);

create index if not exists idx_schedule_exceptions_date
  on public.dentist_schedule_exceptions (exception_date, dentist_id);

-- ----------------------------------------------------------------------------
-- 5. Appointments (Preferred Dentist stored separately from Assigned Dentist)
-- ----------------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  patient_id uuid not null references public.patients(id) on delete restrict,
  preferred_dentist_id text references public.dentists(id) on delete set null,
  preferred_dentist_label text not null default 'Any Available Dentist',
  assigned_dentist_id text references public.dentists(id) on delete set null,
  requested_date date not null,
  confirmed_date date,
  confirmed_time_ist time,
  duration_minutes smallint not null default 30 check (duration_minutes between 10 and 180),
  token_number integer check (token_number is null or token_number > 0),
  estimated_wait_minutes integer check (estimated_wait_minutes is null or estimated_wait_minutes >= 0),
  status text not null default 'PENDING' check (
    status in ('PENDING', 'CLARIFICATION_REQUESTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'NO_SHOW')
  ),
  queue_status text not null default 'NOT_CHECKED_IN' check (
    queue_status in ('NOT_CHECKED_IN', 'WAITING', 'ARRIVED', 'IN_CONSULTATION', 'COMPLETED', 'SKIPPED')
  ),
  requires_reception_verification boolean not null default false,
  admin_notes text,
  clarification_note text,
  rejection_reason text,
  cancellation_reason text,
  approved_by uuid references public.clinic_staff(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_status_req_date
  on public.appointments (status, requested_date desc);

create index if not exists idx_appointments_confirmed_date_dentist
  on public.appointments (confirmed_date, assigned_dentist_id, confirmed_time_ist);

create index if not exists idx_appointments_patient
  on public.appointments (patient_id, created_at desc);

-- Strict DB uniqueness against double-booking same dentist at same date + time
create unique index if not exists idx_appointments_no_double_booking
  on public.appointments (assigned_dentist_id, confirmed_date, confirmed_time_ist)
  where status = 'CONFIRMED'
    and assigned_dentist_id is not null
    and confirmed_date is not null
    and confirmed_time_ist is not null;

-- Strict DB uniqueness for token number per confirmed day
create unique index if not exists idx_appointments_unique_token_per_day
  on public.appointments (confirmed_date, token_number)
  where confirmed_date is not null
    and token_number is not null
    and status in ('CONFIRMED', 'COMPLETED');

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- Server/DB-level overlap & holiday/blocked-slot enforcement before confirming
create or replace function public.fn_validate_appointment_confirmation()
returns trigger
language plpgsql
as $$
declare
  v_dow smallint;
  v_sched record;
  v_overlap_count integer;
  v_holiday_count integer;
  v_blocked_count integer;
  v_new_start interval;
  v_new_end interval;
begin
  if new.status = 'CONFIRMED' then
    if new.assigned_dentist_id is null or new.confirmed_date is null or new.confirmed_time_ist is null or new.token_number is null then
      raise exception 'Confirmed appointment requires assigned_dentist_id, confirmed_date, confirmed_time_ist, and token_number.';
    end if;

    -- 1. Check clinic-wide or dentist-specific holiday
    select count(*) into v_holiday_count
    from public.dentist_schedule_exceptions e
    where e.exception_date = new.confirmed_date
      and e.exception_type = 'holiday'
      and (e.dentist_id is null or e.dentist_id = new.assigned_dentist_id);

    if v_holiday_count > 0 then
      raise exception 'Selected date (%) is marked as a holiday or clinic closure.', new.confirmed_date;
    end if;

    -- 2. Check weekly dentist working schedule if defined
    v_dow := extract(dow from new.confirmed_date)::smallint;
    select * into v_sched
    from public.dentist_schedules s
    where s.dentist_id = new.assigned_dentist_id and s.day_of_week = v_dow
    limit 1;

    if found then
      if not v_sched.is_working_day then
        raise exception 'Assigned dentist does not work on day of week %.', v_dow;
      end if;
      if new.confirmed_time_ist < v_sched.start_time_ist or
         (new.confirmed_time_ist + make_interval(mins => new.duration_minutes))::time > v_sched.end_time_ist then
        raise exception 'Confirmed time (%) is outside dentist working hours.', new.confirmed_time_ist;
      end if;
    end if;

    v_new_start := new.confirmed_time_ist::interval;
    v_new_end := v_new_start + make_interval(mins => new.duration_minutes);

    -- 3. Check blocked slot exceptions
    select count(*) into v_blocked_count
    from public.dentist_schedule_exceptions e
    where e.exception_date = new.confirmed_date
      and e.exception_type = 'blocked_slot'
      and (e.dentist_id is null or e.dentist_id = new.assigned_dentist_id)
      and v_new_start < e.end_time_ist::interval
      and v_new_end > e.start_time_ist::interval;

    if v_blocked_count > 0 then
      raise exception 'Requested time overlaps a blocked slot on %.', new.confirmed_date;
    end if;

    -- 4. Check overlapping CONFIRMED appointments for same assigned dentist
    select count(*) into v_overlap_count
    from public.appointments a
    where a.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and a.status = 'CONFIRMED'
      and a.assigned_dentist_id = new.assigned_dentist_id
      and a.confirmed_date = new.confirmed_date
      and a.confirmed_time_ist is not null
      and v_new_start < (a.confirmed_time_ist::interval + make_interval(mins => a.duration_minutes))
      and v_new_end > a.confirmed_time_ist::interval;

    if v_overlap_count > 0 then
      raise exception 'Time conflict: Dentist % already has an overlapping confirmed appointment on % at %.',
        new.assigned_dentist_id, new.confirmed_date, new.confirmed_time_ist;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_appointment_confirmation on public.appointments;
create trigger trg_validate_appointment_confirmation
  before insert or update on public.appointments
  for each row execute function public.fn_validate_appointment_confirmation();

-- ----------------------------------------------------------------------------
-- 6. Appointment Status History
-- ----------------------------------------------------------------------------
create table if not exists public.appointment_status_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  previous_status text,
  new_status text not null,
  previous_queue_status text,
  new_queue_status text,
  changed_by uuid references public.clinic_staff(id) on delete set null,
  note text,
  changed_at timestamptz not null default now()
);

create index if not exists idx_status_history_appt
  on public.appointment_status_history (appointment_id, changed_at desc);

-- ----------------------------------------------------------------------------
-- 7. Appointment Verification Tokens (QR-based check-in / slip verification)
-- ----------------------------------------------------------------------------
create table if not exists public.appointment_verification_tokens (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  token_hash text not null unique,
  verification_code text not null,
  expires_at timestamptz not null,
  verified_at timestamptz,
  verified_by uuid references public.clinic_staff(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. Appointment Confirmation Documents (PDF Slips ONLY - No Prescriptions)
-- ----------------------------------------------------------------------------
create table if not exists public.appointment_confirmation_documents (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  document_number text not null unique,
  version integer not null default 1 check (version > 0),
  generation_status text not null default 'GENERATED' check (
    generation_status in ('PENDING', 'GENERATED', 'FAILED', 'SUPERSEDED')
  ),
  storage_path text,
  generated_by uuid references public.clinic_staff(id) on delete set null,
  generated_at timestamptz not null default now(),
  error_message text
);

create index if not exists idx_confirmation_docs_appt
  on public.appointment_confirmation_documents (appointment_id, version desc);

-- ----------------------------------------------------------------------------
-- 9. Communication Consent Records
-- ----------------------------------------------------------------------------
create table if not exists public.communication_consent_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  whatsapp_updates_consent boolean not null default false,
  post_visit_followup_consent boolean not null default false,
  consent_source text not null default 'web_booking_popup',
  recorded_at timestamptz not null default now()
);

create index if not exists idx_consent_patient
  on public.communication_consent_records (patient_id, recorded_at desc);

-- ----------------------------------------------------------------------------
-- 10. Notification Jobs & 11. Notification Delivery Logs
-- ----------------------------------------------------------------------------
create table if not exists public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  job_type text not null check (
    job_type in (
      'APPOINTMENT_CONFIRMATION',
      'REMINDER_60_MIN',
      'RESCHEDULE_NOTICE',
      'CANCELLATION_NOTICE',
      'CLARIFICATION_REQUEST',
      'POST_VISIT_FOLLOWUP'
    )
  ),
  channel text not null default 'whatsapp' check (channel = 'whatsapp'),
  scheduled_for timestamptz not null,
  status text not null default 'QUEUED' check (
    status in ('QUEUED', 'DUE', 'SENT', 'SIMULATED', 'CANCELLED', 'FAILED', 'SKIPPED_NO_CONSENT')
  ),
  template_name text,
  payload_preview text not null,
  retry_count smallint not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notification_jobs_status_sched
  on public.notification_jobs (status, scheduled_for);

-- Prevent duplicate active 60-min reminders or confirmation jobs per appointment
create unique index if not exists idx_notification_jobs_dedup_active
  on public.notification_jobs (appointment_id, job_type)
  where job_type in ('APPOINTMENT_CONFIRMATION', 'REMINDER_60_MIN')
    and status in ('QUEUED', 'DUE');

drop trigger if exists trg_notification_jobs_updated_at on public.notification_jobs;
create trigger trg_notification_jobs_updated_at
  before update on public.notification_jobs
  for each row execute function public.set_updated_at();

create table if not exists public.notification_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  notification_job_id uuid references public.notification_jobs(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  channel text not null default 'whatsapp',
  recipient_masked text not null,
  delivery_status text not null check (
    delivery_status in ('SIMULATED_LOGGED', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'CANCELLED')
  ),
  provider_message_id text,
  payload_summary text,
  error_detail text,
  logged_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 12. Follow-Up Schedules (Admin-controlled & separate patient consent verified)
-- ----------------------------------------------------------------------------
create table if not exists public.follow_up_schedules (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  dentist_id text references public.dentists(id) on delete set null,
  scheduled_date date not null,
  scheduled_time_ist time not null default '10:00:00',
  follow_up_reason text not null,
  requires_consent_verified boolean not null default false,
  status text not null default 'SCHEDULED' check (
    status in ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'SKIPPED_NO_CONSENT')
  ),
  created_by uuid references public.clinic_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_follow_up_schedules_updated_at on public.follow_up_schedules;
create trigger trg_follow_up_schedules_updated_at
  before update on public.follow_up_schedules
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 13. Payment Records (PAY AT CLINIC only — Independent of Confirmation)
-- ----------------------------------------------------------------------------
create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete restrict,
  payment_model text not null default 'PAY_AT_CLINIC' check (payment_model = 'PAY_AT_CLINIC'),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  amount_paid numeric(10, 2) not null default 0 check (amount_paid >= 0),
  refunded_amount numeric(10, 2) not null default 0 check (refunded_amount >= 0),
  outstanding_balance numeric(10, 2) generated always as (greatest(total_amount - amount_paid, 0)) stored,
  payment_method text check (payment_method is null or payment_method in ('Cash', 'UPI', 'Card')),
  payment_date timestamptz,
  reference_number text,
  payment_status text not null default 'UNPAID' check (
    payment_status in ('UNPAID', 'PARTIAL', 'PAID', 'REFUNDED')
  ),
  notes text,
  recorded_by uuid references public.clinic_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_records_appt
  on public.payment_records (appointment_id, created_at desc);

drop trigger if exists trg_payment_records_updated_at on public.payment_records;
create trigger trg_payment_records_updated_at
  before update on public.payment_records
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. Clinic Configuration & 15. Approved FAQ Knowledge Base & 16. Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.clinic_configuration (
  id text primary key default 'default',
  clinic_name text not null default 'SmileCraft Dental Studio',
  tagline text not null default 'Thoughtful, modern dental care.',
  city text not null default 'Hyderabad',
  timezone text not null default 'Asia/Kolkata',
  contact_phone text,
  whatsapp_number text,
  contact_email text,
  address_line1 text,
  address_line2 text,
  opening_hours jsonb not null default '[]'::jsonb,
  default_slot_minutes smallint not null default 30,
  reminder_lead_minutes smallint not null default 60,
  whatsapp_cloud_enabled boolean not null default false,
  follow_up_enabled boolean not null default true,
  updated_by uuid references public.clinic_staff(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.approved_faq_knowledge_base (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  question text not null,
  answer text not null,
  keywords text[] not null default array[]::text[],
  sort_order integer not null default 0,
  is_published boolean not null default true,
  updated_by uuid references public.clinic_staff(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_staff_id uuid references public.clinic_staff(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);
