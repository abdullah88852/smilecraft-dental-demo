# SmileCraft Dental Studio — Netlify & Production Deployment Guide

> **Portfolio / Integration Notice**: Do **not** commit `.env.local` or put server secrets into source files or `NEXT_PUBLIC_*` variables. Unconfigured external services remain **INACTIVE** (`503` / `Not Connected`) rather than faking live deliveries.

---

## 1. Netlify Build Configuration (`netlify.toml`)

The repository includes `netlify.toml` pre-configured for the Next.js App Router (`next@^15.2.0`):

- **Build command**: `npm run build`
- **Publish directory**: `.next`
- **Adapter plugin**: `@netlify/plugin-nextjs` (supports App Router SSR routes, API route handlers, Supabase cookie middleware, dynamic PDF streaming, and `sitemap.xml`/`robots.txt`)
- **HTTP security headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `no-store` caching on `/api/*`, `/admin/*`, `/verify-appointment/*`, and `/confirmation`, plus `X-Robots-Tag: noindex, nofollow` on operational/verification routes.

If deploying via Netlify UI without automatic plugin provisioning, install `@netlify/plugin-nextjs` in Netlify Integrations or keep Netlify's auto-detected Next.js Runtime enabled.

---

## 2. Required Environment Variables

Set these in **Netlify Dashboard -> Site configuration -> Environment variables** (never commit `.env.local` to Git):

### A. Site & Production Domain
| Variable | Scope | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public / Build & Runtime | Canonical production URL e.g. `https://www.yourdentalclinic.in` (used by `sitemap.xml`, `robots.txt`, canonical tags, and QR verification URLs inside A4 confirmation PDFs) |

### B. Supabase (Database & Staff Auth)
| Variable | Scope | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client & SSR | Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client & SSR | Supabase `anon` public key (safe with RLS enabled) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only Secret** | Never prefix with `NEXT_PUBLIC_`. Used strictly inside Route Handlers and verification services |
| `APPOINTMENT_QR_SIGNING_SECRET` | **Server-Only Secret** | Random 64-character hex string used to HMAC-sign and encrypt verification tokens |

### C. WhatsApp Business Platform Cloud API (Server-Only)
Leave blank to keep WhatsApp **INACTIVE ("Not Connected")** until Meta onboarding is complete:
| Variable | Scope | Notes |
| --- | --- | --- |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Server-Only Secret | Meta Business WABA ID |
| `WHATSAPP_PHONE_NUMBER_ID` | Server-Only Secret | Verified clinic WhatsApp Business phone number ID |
| `META_APP_ID` | Server-Only Secret | Meta Developer App ID |
| `META_APP_SECRET` | **Server-Only Secret** | Used to verify `X-Hub-Signature-256` webhook HMAC |
| `WHATSAPP_ACCESS_TOKEN` | **Server-Only Secret** | Permanent System User token with `whatsapp_business_messaging` |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | **Server-Only Secret** | Custom verify string configured in Meta Webhook UI |
| `WHATSAPP_TEMPLATE_CONFIRMATION` | Server-Only | Approved template e.g. `appointment_confirmed_pdf_v1` |
| `WHATSAPP_TEMPLATE_REMINDER` | Server-Only | Approved 60-min reminder template e.g. `appointment_reminder_60m_v1` |
| `WHATSAPP_TEMPLATE_RESCHEDULE` | Server-Only | Approved template e.g. `appointment_rescheduled_v1` |
| `WHATSAPP_TEMPLATE_CANCELLED` | Server-Only | Approved template e.g. `appointment_cancelled_v1` |
| `WHATSAPP_TEMPLATE_FOLLOWUP` | Server-Only | Approved template e.g. `post_visit_followup_v1` |

### D. Reminder Cron Worker & Optional AI FAQ Provider (Server-Only)
| Variable | Scope | Notes |
| --- | --- | --- |
| `CRON_SECRET` | **Server-Only Secret** | Bearer secret guarding `POST /api/whatsapp/process-reminders` |
| `GEMINI_API_KEY` (or `OPENAI_API_KEY`) | **Server-Only Secret** | Optional. When omitted, clinic assistant uses approved static FAQ KB matching only |
| `GEMINI_MODEL` / `OPENAI_MODEL` | Server-Only | Defaults: `gemini-2.0-flash` / `gpt-4o-mini` |

---

## 3. Supabase Database & Migration Steps

Apply migrations sequentially in **Supabase SQL Editor** or via Supabase CLI:
1. `supabase/migrations/202612090001_initial_schema.sql`
2. `supabase/migrations/202612090002_rls_policies.sql`
3. `supabase/migrations/202612090003_confirmation_documents_qr.sql`
4. `supabase/migrations/202612090004_whatsapp_cloud_automation.sql`
5. `supabase/migrations/202612090005_whatsapp_ai_assistant.sql`
6. `supabase/migrations/202612100006_pay_at_clinic_receipts.sql`
7. `supabase/seed.sql` (seed clinic defaults, approved FAQs, and initial dentists—customize before real launch)

### Creating the First Admin Account (No Public Signup)
1. In **Supabase Authentication -> Users**, invite/create the Owner staff user with email & strong password.
2. Copy their `auth.users.id` UUID and insert one active row into `public.clinic_staff`:
   ```sql
   insert into public.clinic_staff (id, full_name, email, role, is_active)
   values ('<AUTH_USER_UUID>', 'Clinic Owner', 'owner@yourclinic.example', 'owner', true);
   ```
3. Only `owner`, `administrator`, `receptionist`, and `dentist` accounts in `clinic_staff` with `is_active = true` can sign in at `/admin/login`.

---

## 4. WhatsApp Webhook & 60-Minute Reminder Scheduler Setup

1. **Webhook Callback URL**:
   `https://<your-production-domain>/api/webhooks/whatsapp`
   - **Verify Token**: Must match `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
   - **Subscribed Fields**: `messages` (covers delivery status updates & incoming messages)
   - Meta `X-Hub-Signature-256` verification uses `META_APP_SECRET`.
2. **60-Minute Reminder Job Worker**:
   Schedule an external cron service or Netlify Scheduled Function every 5 minutes to call:
   ```bash
   curl -X POST https://<your-production-domain>/api/whatsapp/process-reminders \
     -H "Authorization: Bearer $CRON_SECRET"
   ```
   Reminders use `Asia/Kolkata` (`IST`) and fire **only once**, 60 minutes before `confirmed_time_ist` (when `whatsapp_updates_consent = true`).

---

## 5. Production Domain & Verified Business SEO Activation

While `clinicConfig.clinic.isVerifiedClinic === false` in `src/config/clinicConfig.ts`:
- Public pages safely output `robots: noindex, nofollow`.
- `LocalBusiness` / `Dentist` JSON-LD (`src/components/seo/ClinicJsonLd.tsx`) stays completely disabled.
- Navbar shows the small `Demo` badge.

Before going live for a verified operating clinic:
1. Update `src/config/clinicConfig.ts` with verified clinic phone (`phoneE164`, `phoneDisplay`), WhatsApp number, email, verified Hyderabad address, authorised Google Maps embed/directions URLs, and hours.
2. Have legal counsel review `/privacy-policy` and `/terms`.
3. Set `isVerifiedClinic: true` (and `enableLocalBusinessJsonLd: true` if verified address/phone exist) and set `NEXT_PUBLIC_SITE_URL`.

---

## 6. Current Integration Matrix (Before Env Vars Are Supplied)

| Feature | Status Without Secrets | Status Once Env Vars + SQL Applied |
| --- | --- | --- |
| Public Website, Booking Popup UI, Treatments, Team, Gallery, FAQ | Active | Active |
| Booking Request Persistence, Admin `/admin` Dashboard, QR Verification, A4 Confirmation & Receipt PDFs | Inactive (`503` / `/admin/login`) | **Active** |
| WhatsApp Confirmation PDF, 60-Min Reminder, Follow-Ups, Inbound AI Webhook | Inactive (`Not Connected`) | **Active** |
| Online Checkout / Razorpay | Intentionally **Inactive** (`Pay at Clinic` only — see `docs/RAZORPAY_FUTURE_ARCHITECTURE.md`) | Remains `Pay at Clinic` |

---

## 7. Step-by-Step Netlify Deploy Checklist

1. Push clean branch (verify `git status` does **not** contain `.env.local`).
2. Connect repository to Netlify -> verify build command `npm run build` and `@netlify/plugin-nextjs`.
3. Add all Environment Variables in Netlify Site Settings (keep secret keys out of `NEXT_PUBLIC_*`).
4. Trigger deploy and verify production domain HTTPS + `NEXT_PUBLIC_SITE_URL`.
5. Run SQL migrations `0001`–`0006` + `seed.sql` + insert Owner row in `clinic_staff`.
6. Sign in at `https://<domain>/admin/login` and test an end-to-end fictional booking -> approve -> A4 slip PDF -> `/verify-appointment/[token]` -> Pay at Clinic receipt PDF.
7. Optionally configure Meta Webhook URL & `CRON_SECRET` schedule for live WhatsApp delivery.
