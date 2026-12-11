-- ============================================================================
-- Migration 0008: Make patients.age and patients.gender nullable for simplified
-- public appointment request submission while preserving existing data,
-- generated `is_minor` logic (age < 18), and guardian verification checks.
-- ============================================================================

alter table public.patients
  alter column age drop not null,
  alter column gender drop not null;

alter table public.patients
  drop constraint if exists patients_minor_guardian_chk;

alter table public.patients
  add constraint patients_minor_guardian_chk check (
    age is null
    or age >= 18
    or (guardian_name is not null and char_length(trim(guardian_name)) >= 2)
  );
