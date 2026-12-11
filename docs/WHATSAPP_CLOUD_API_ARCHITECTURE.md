# SmileCraft Dental Studio — Official WhatsApp Business Platform Cloud API Architecture

> **Connection Policy:** When any of `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_PHONE_NUMBER_ID`, `META_APP_ID`, `META_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, or `WHATSAPP_WEBHOOK_VERIFY_TOKEN` is missing, the WhatsApp integration stays **DISABLED** (`Not Connected`). Confirmation previews and schedules are logged inside Supabase for staff review, and **no claims of real WhatsApp delivery** are made.

---

## 1. Server-Only Environment Variables

All credentials live exclusively on the server (`.env.local` or host secret manager — never `NEXT_PUBLIC_*`):

| Variable | Purpose |
| --- | --- |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Meta WABA ID |
| `WHATSAPP_PHONE_NUMBER_ID` | Verified clinic phone number ID |
| `META_APP_ID` | Meta developer app identifier |
| `META_APP_SECRET` | Verifies `X-Hub-Signature-256` on webhooks |
| `WHATSAPP_ACCESS_TOKEN` | Permanent System User Bearer token |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Verifies Meta `hub.mode=subscribe` handshake |
| `WHATSAPP_TEMPLATE_CONFIRMATION` | Approved confirmation + PDF header template (`appointment_confirmed_pdf_v1`) |
| `WHATSAPP_TEMPLATE_REMINDER` | Approved 60-min reminder template (`appointment_reminder_60m_v1`) |
| `WHATSAPP_TEMPLATE_RESCHEDULE` | Approved reschedule notice template (`appointment_rescheduled_v1`) |
| `WHATSAPP_TEMPLATE_CANCELLED` | Approved cancellation template (`appointment_cancelled_v1`) |
| `WHATSAPP_TEMPLATE_FOLLOWUP` | Approved optional post-visit check-in template (`post_visit_followup_v1`) |
| `CRON_SECRET` | Bearer secret authorizing `/api/whatsapp/process-reminders` cron invocations |

---

## 2. Implemented Workflows

1. **Admin Approval & Reschedule Confirmation with PDF Attachment** (`POST /api/admin/appointments/[id]/action`):
   - Assigns actual dentist, confirmed date, confirmed time (IST), token number, and generates a fresh A4 confirmation PDF slip (`pdf-lib` + embedded verification QR).
   - Verifies patient's `whatsapp_updates_consent`.
   - Uploads the PDF bytes directly via Meta Media API (`POST /v21.0/{PHONE_NUMBER_ID}/media`) — never exposing unrestricted public patient documents — and sends `appointment_confirmed_pdf_v1` with the uploaded `media_id`.
   - When Meta Cloud API is unavailable or consent is absent, keeps `/confirmation` on-screen A4 PDF download active.
2. **Strictly ONE Automatic 60-Minute Reminder (`Asia/Kolkata`)**:
   - Scheduled at `confirmed_date + confirmed_time_ist - 60 minutes` (`Asia/Kolkata`).
   - Uses deterministic `dedupe_key` constraints to prevent duplicate sends.
   - Automatically cancelled on rejection/cancellation/STOP opt-out and updated on rescheduling. No 30-minute reminder exists.
   - Executed by `POST /api/whatsapp/process-reminders` (authenticated by `CRON_SECRET` or active clinic staff session).
3. **Admin-Controlled Post-Visit Follow-Ups** (`POST /api/admin/follow-ups`):
   - Never auto-dispatched after 7 days (`+7 days` is an optional UI quick-fill suggestion only).
   - Requires a `COMPLETED` appointment and verified separate `post_visit_followup_consent = true`.
   - Supports reviewable templates, rescheduling, and cancellation.

---

## 3. Meta Cloud API Webhook (`/api/webhooks/whatsapp`)

- **`GET /api/webhooks/whatsapp`**: Responds cleanly to `hub.mode=subscribe` & constant-time `hub.verify_token` verification.
- **`POST /api/webhooks/whatsapp`**:
  - Validates `X-Hub-Signature-256` HMAC using `META_APP_SECRET` (`401` on invalid signature).
  - Deduplicates repeated deliveries via `whatsapp_webhook_events(webhook_key)` and `notification_delivery_logs(webhook_event_id)` unique indexes.
  - Updates `sent`, `delivered`, `read`, and `failed` statuses (scheduling retry windows on transient failures).
  - Processes inbound `STOP` / `UNSUBSCRIBE` / `OPT OUT` replies by revoking future WhatsApp updates/follow-up consent and cancelling queued jobs immediately.
