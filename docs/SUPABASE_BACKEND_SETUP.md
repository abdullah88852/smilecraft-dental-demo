# SmileCraft Dental Studio — Supabase Backend & Security Setup Guide

This guide explains how to connect the Next.js application to **Supabase PostgreSQL** and **Supabase Authentication** for `/admin` and live appointment storage.

---

## 1. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# SERVER-ONLY SECRET KEYS (Never expose to client bundles or NEXT_PUBLIC_*)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
APPOINTMENT_QR_SIGNING_SECRET=generate-a-random-64-char-hex-string
```

> **Security Rule:** `.env.local` is ignored by `.gitignore` and must never be committed. `SUPABASE_SERVICE_ROLE_KEY` and `APPOINTMENT_QR_SIGNING_SECRET` are strictly restricted to server-side Next.js Route Handlers.

---

## 2. Database Schema, Constraints & RLS Migrations

Open your Supabase Dashboard → **SQL Editor** and run these files in exact order:

1. `supabase/migrations/202612090001_initial_schema.sql`
   - Creates all 16 tables (`patients`, `dentists`, `clinic_staff`, `dentist_schedules`, `dentist_schedule_exceptions`, `appointments`, `appointment_status_history`, `appointment_verification_tokens`, `appointment_confirmation_documents`, `communication_consent_records`, `notification_jobs`, `notification_delivery_logs`, `follow_up_schedules`, `payment_records`, `clinic_configuration`, `approved_faq_knowledge_base`, `admin_audit_logs`).
   - Enforces PostgreSQL constraints & triggers preventing conflicting double-booked appointments, duplicate daily token numbers, holidays, and blocked slots (`Asia/Kolkata` timezone).
2. `supabase/migrations/202612090002_rls_policies.sql`
   - Enables Row Level Security (`RLS`) on all 17 tables.
   - Blocks all public read/write access to patient PII, appointments, consent records, payments, and audit logs.
3. `supabase/migrations/202612090003_confirmation_documents_qr.sql`
   - Adds confirmation document revocation/superseding versioning, `REVOKED`/`ACTIVE` QR token states (one active token per confirmed visit), AES-256-GCM token storage, and HMAC integrity binding.
4. `supabase/migrations/202612090004_whatsapp_cloud_automation.sql`
   - Enforces the strict 60-minute reminder lead time rule, adds idempotent `dedupe_key` & `webhook_event_id` constraints, `whatsapp_webhook_events` RLS audit table, and template/preview fields for follow-up schedules.
5. `supabase/migrations/202612090005_whatsapp_ai_assistant.sql`
   - Adds `whatsapp_conversations`, `whatsapp_conversation_messages`, and `assistant_unanswered_questions` with staff RBAC policies and FAQ knowledge base management permissions.
6. `supabase/migrations/202612100006_pay_at_clinic_receipts.sql`
   - Adds `configured_consultation_fee`, receipt numbers, `Other` payment method support, and immutable `payment_history_logs` ledger for audited Pay-at-Clinic adjustments.
7. `supabase/seed.sql`
   - Seeds placeholder dentists (`dentist-1..3`), Mon–Sat schedules, initial clinic configuration, approved non-diagnostic FAQ items, and fictional sample test appointments.

---

## 3. Configure Supabase Authentication (Disable Public Signup)

1. In Supabase Dashboard → **Authentication → Providers → Email**, make sure **Enable Email Signup** / public open registration is handled safely (admin accounts are invite-only; only users also mapped inside `public.clinic_staff` with `is_active = true` are allowed into `/admin`).
2. Create an Owner/Admin user under **Authentication → Users → Add User**.
3. Copy that user's `id` (UUID) and insert them into `public.clinic_staff`:

```sql
insert into public.clinic_staff (auth_user_id, email, full_name, role, is_active)
values (
  'PASTE-AUTH-USER-UUID-HERE',
  'owner@yourclinic.com',
  'Clinic Owner Name',
  'owner',
  true
);
```

Supported RBAC roles:
- `owner`: Full access to all modules, dentist management, staff/settings, payments, audit logs.
- `administrator`: Full operational access including dentists, settings, payments, and audit logs.
- `receptionist`: Appointments, approval/slot/token assignment, queue, PDF slips, Pay-at-Clinic payments, WhatsApp queue, schedule blocks.
- `dentist`: Scoped access to their own assigned appointments, queue completion transitions, confirmation slips, and follow-up scheduling (`linked_dentist_id` should be set to their `dentists.id`).

---

## 4. Deployment Platform Notes (Vercel / Netlify SSR)

Because `/admin` and `/api/*` execute server-side authentication and Supabase service-role operations:
- `next.config.ts` uses standard dynamic Next.js server rendering (not `output: "export"`).
- Add the four environment variables from Section 1 in your hosting platform's secret environment manager.
- Use `npm run build` followed by `npm run start` (or platform-managed Next.js runtime).
