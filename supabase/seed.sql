-- ============================================================================
-- SmileCraft Dental Studio - Initial Test / Showcase Seed Data
-- Safe to run repeatedly after migrations 0001 through 0006.
-- All patient contacts & clinic configuration details are FICTIONAL DEMO DATA.
-- ============================================================================

insert into public.clinic_configuration (
  id,
  clinic_name,
  tagline,
  city,
  timezone,
  contact_phone,
  whatsapp_number,
  contact_email,
  address_line1,
  address_line2,
  opening_hours,
  default_slot_minutes,
  reminder_lead_minutes,
  whatsapp_cloud_enabled,
  follow_up_enabled
)
values (
  'default',
  'SmileCraft Dental Studio',
  'Thoughtful, modern dental care in Hyderabad.',
  'Hyderabad',
  'Asia/Kolkata',
  null,
  null,
  null,
  'Pending Verified Clinic Street Address',
  'Hyderabad, Telangana (Onboarding Placeholder)',
  '[{"day":"Monday - Saturday","time":"09:30 AM - 08:00 PM"},{"day":"Sunday","time":"Closed"}]'::jsonb,
  30,
  60,
  false,
  true
)
on conflict (id) do nothing;

-- Seed 3 Placeholder Dentists matching frontend slugs
insert into public.dentists (id, slug, full_name, specialisation, qualification_summary, bio, photo_url, languages, is_active, accepting_requests, default_slot_minutes)
values
  ('dentist-1', 'dentist-1', 'Dr. [Placeholder Name 01]', 'General & Preventive Dentistry', 'Pending Clinic Onboarding Verification', 'Focuses on gentle comprehensive check-ups, patient comfort, and clear treatment walkthroughs.', '/images/dentist-1.jpg', array['English', 'Hindi', 'Telugu'], true, true, 30),
  ('dentist-2', 'dentist-2', 'Dr. [Placeholder Name 02]', 'Endodontics & Implantology', 'Pending Clinic Onboarding Verification', 'Focuses on microscopy-assisted root canal consultations and restorative implant planning.', '/images/dentist-2.jpg', array['English', 'Hindi', 'Telugu'], true, true, 30),
  ('dentist-3', 'dentist-3', 'Dr. [Placeholder Name 03]', 'Orthodontics & Pediatric Care', 'Pending Clinic Onboarding Verification', 'Focuses on calm children''s visits, clear aligners, and modern orthodontic care.', '/images/dentist-3.jpg', array['English', 'Telugu', 'Hindi'], true, true, 30)
on conflict (id) do nothing;

-- Mon-Sat default schedule (Sun closed) for each seeded dentist
insert into public.dentist_schedules (dentist_id, day_of_week, is_working_day, start_time_ist, end_time_ist, break_start_ist, break_end_ist)
select
  d.id,
  dow,
  (dow <> 0),
  '09:30:00'::time,
  '20:00:00'::time,
  '13:30:00'::time,
  '14:30:00'::time
from public.dentists d
cross join generate_series(0, 6) as dow
on conflict (dentist_id, day_of_week) do nothing;

-- Seed Approved Clinic FAQ Knowledge Base (duplicate-safe check on category + question)
insert into public.approved_faq_knowledge_base (category, question, answer, keywords, sort_order, is_published)
select v.category, v.question, v.answer, v.keywords, v.sort_order, v.is_published
from (
  values
    ('Appointments', 'How do appointment requests work?', 'Submit your preferred dentist (or Any Available Dentist), patient details, and requested date in the popup. Our clinic team confirms your exact time slot and token number.', array['book', 'appointment', 'slot', 'token'], 1, true),
    ('Payment', 'Do I need to pay online before visiting?', 'No. SmileCraft operates on a Payment at Clinic model (Cash, UPI, or Card after arrival). Online payments are not required.', array['payment', 'pay', 'upi', 'cash', 'razorpay'], 2, true),
    ('Clinic Hours', 'What are clinic hours?', 'Studio hours are Monday to Saturday, 9:30 AM to 8:00 PM IST. The clinic is closed on Sundays.', array['hours', 'timings', 'sunday', 'open'], 3, true),
    ('Safety', 'Can this assistant diagnose dental pain or suggest tablets?', 'No. Our clinic assistant shares general studio information only. Please consult a qualified dentist in person for diagnosis or prescriptions.', array['pain', 'diagnosis', 'medicine', 'prescription'], 4, true)
) as v(category, question, answer, keywords, sort_order, is_published)
where not exists (
  select 1
  from public.approved_faq_knowledge_base f
  where f.category = v.category
    and f.question = v.question
);

-- Fictional sample test patient & appointment records (fully idempotent + Sunday-UTC safe)
do $$
declare
  v_utc_today date := (now() at time zone 'utc')::date;
  v_confirmed_date date;
  v_pending_date date;
  v_p1 uuid;
  v_p2 uuid;
  v_a1 uuid;
  v_a2 uuid;
begin
  -- If UTC date is Sunday (dow = 0), shift sample CONFIRMED appointment to Monday so trigger passes
  v_confirmed_date := case
    when extract(dow from v_utc_today) = 0 then v_utc_today + 1
    else v_utc_today
  end;
  v_pending_date := v_utc_today + 1;

  -- 1. Resolve or insert fictional demo Patient 1
  select id into v_p1
  from public.patients
  where mobile_e164 = '+919000011111'
    and lower(full_name) = lower('Rahul Verma (Test)')
  limit 1;

  if v_p1 is null then
    insert into public.patients (full_name, age, gender, mobile_e164, email, preferred_language)
    values ('Rahul Verma (Test)', 31, 'Male', '+919000011111', 'rahul.test@example.com', 'English')
    on conflict do nothing
    returning id into v_p1;

    if v_p1 is null then
      select id into v_p1
      from public.patients
      where mobile_e164 = '+919000011111'
        and lower(full_name) = lower('Rahul Verma (Test)')
      limit 1;
    end if;
  end if;

  -- 2. Resolve or insert fictional demo Patient 2 (Minor with guardian)
  select id into v_p2
  from public.patients
  where mobile_e164 = '+919000022222'
    and lower(full_name) = lower('Ananya Reddy (Test Minor)')
  limit 1;

  if v_p2 is null then
    insert into public.patients (full_name, age, gender, mobile_e164, email, guardian_name, guardian_verified, preferred_language)
    values ('Ananya Reddy (Test Minor)', 14, 'Female', '+919000022222', null, 'Lakshmi Reddy (Guardian)', false, 'Telugu')
    on conflict do nothing
    returning id into v_p2;

    if v_p2 is null then
      select id into v_p2
      from public.patients
      where mobile_e164 = '+919000022222'
        and lower(full_name) = lower('Ananya Reddy (Test Minor)')
      limit 1;
    end if;
  end if;

  -- 3. Resolve or insert fictional demo CONFIRMED appointment (slot/token conflict safe)
  select id into v_a1
  from public.appointments
  where booking_ref = 'SC-TEST-1001'
  limit 1;

  if v_a1 is null
     and v_p1 is not null
     and not exists (
       select 1
       from public.appointments a
       where (
         a.confirmed_date = v_confirmed_date
         and a.token_number = 1
         and a.status in ('CONFIRMED', 'COMPLETED')
       )
       or (
         a.assigned_dentist_id = 'dentist-1'
         and a.confirmed_date = v_confirmed_date
         and a.confirmed_time_ist = '11:00:00'::time
         and a.status = 'CONFIRMED'
       )
     )
  then
    insert into public.appointments (
      booking_ref, patient_id, preferred_dentist_id, preferred_dentist_label,
      assigned_dentist_id, requested_date, confirmed_date, confirmed_time_ist,
      token_number, estimated_wait_minutes, status, queue_status, requires_reception_verification
    ) values (
      'SC-TEST-1001', v_p1, 'dentist-1', 'Dr. [Placeholder Name 01]',
      'dentist-1', v_confirmed_date, v_confirmed_date, '11:00:00'::time,
      1, 10, 'CONFIRMED', 'WAITING', false
    )
    on conflict (booking_ref) do nothing
    returning id into v_a1;
  end if;

  -- 4. Resolve or insert fictional demo PENDING appointment
  select id into v_a2
  from public.appointments
  where booking_ref = 'SC-TEST-1002'
  limit 1;

  if v_a2 is null and v_p2 is not null then
    insert into public.appointments (
      booking_ref, patient_id, preferred_dentist_id, preferred_dentist_label,
      assigned_dentist_id, requested_date, status, queue_status, requires_reception_verification
    ) values (
      'SC-TEST-1002', v_p2, null, 'Any Available Dentist',
      null, v_pending_date, 'PENDING', 'NOT_CHECKED_IN', true
    )
    on conflict (booking_ref) do nothing
    returning id into v_a2;
  end if;

  -- 5. Idempotent communication consent records
  if v_p1 is not null and v_a1 is not null and not exists (
    select 1 from public.communication_consent_records
    where patient_id = v_p1 and appointment_id = v_a1
  ) then
    insert into public.communication_consent_records (patient_id, appointment_id, whatsapp_updates_consent, post_visit_followup_consent)
    values (v_p1, v_a1, true, true);
  end if;

  if v_p2 is not null and v_a2 is not null and not exists (
    select 1 from public.communication_consent_records
    where patient_id = v_p2 and appointment_id = v_a2
  ) then
    insert into public.communication_consent_records (patient_id, appointment_id, whatsapp_updates_consent, post_visit_followup_consent)
    values (v_p2, v_a2, true, false);
  end if;

  -- 6. Idempotent Pay-at-Clinic placeholder payment record
  if v_p1 is not null and v_a1 is not null and not exists (
    select 1 from public.payment_records
    where appointment_id = v_a1
  ) then
    insert into public.payment_records (appointment_id, patient_id, total_amount, amount_paid, payment_status, notes)
    values (v_a1, v_p1, 500.00, 0.00, 'UNPAID', 'Pay at clinic consultation fee placeholder');
  end if;
end $$;
