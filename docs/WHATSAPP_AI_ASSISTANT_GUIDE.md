# SmileCraft Dental Studio — WhatsApp AI Clinic Information Assistant Guide

> **Scope & Medical Safety Guarantee:** The SmileCraft assistant is strictly an informational & customer-support responder. Before any AI model is invoked, server guardrails intercept and refuse symptoms, diagnoses, medication queries, and personal treatment recommendations, and escalate acute emergencies immediately.

---

## 1. Environment Variables (Server-Only)

Never add AI or WhatsApp keys to `NEXT_PUBLIC_*` environment variables:

```bash
# Choose ONE approved AI provider (optional; falls back cleanly to Approved KB Demo Mode)
GEMINI_API_KEY=your-google-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash

# OR
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o-mini
```

When neither `GEMINI_API_KEY` nor `OPENAI_API_KEY` is configured (or when Meta WhatsApp Cloud API keys are missing):
- Production WhatsApp AI delivery remains **DISABLED (`Not Connected`)**.
- Staff can safely test all flows using the **Admin Demo Preview Sandbox** inside `/admin` → **AI Assistant & KB** backed by the approved clinic FAQ dataset.

---

## 2. Privacy & Data Minimization

- Incoming inquiries are stripped of phone numbers and email addresses (`sanitizeNonPiiQuestion`) before logging in `assistant_unanswered_questions` or sending to an external LLM.
- Patient names, mobile numbers, ages, and personal appointment records are **never** sent to external AI prompts.
- Questions asking about personal booking status or cancellation are intercepted (`PERSONAL_APPT_PRIVACY_GUARD`) and directed to `/confirmation` (which requires both Booking Reference + Registered Mobile) or human reception handoff.

---

## 3. Human Handoff & Conversation Inbox Workflow

1. Incoming WhatsApp messages trigger `/api/webhooks/whatsapp` (verified via `X-Hub-Signature-256`).
2. If the patient writes `"Talk to reception"`, `"Human agent"`, or `"Speak to staff"`, `whatsapp_conversations.handoff_status` changes to `HUMAN_HANDOFF`.
3. While `handoff_status = 'HUMAN_HANDOFF'`, all automated AI/bot replies pause completely.
4. Clinic staff reply inside `/admin` → **AI Assistant & KB → Conversation Inbox & Handoff**, and click **Resume Bot** or **Mark Resolved** when complete.
5. Unmatched general questions are logged in **Unanswered Log** for one-click conversion into approved `approved_faq_knowledge_base` entries.
