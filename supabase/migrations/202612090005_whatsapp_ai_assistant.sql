-- ============================================================================
-- Phase 6 Migration: WhatsApp AI Clinic Information Assistant & Human Handoff
-- Strictly general clinic info & customer support (no medical diagnosis/Rx).
-- ============================================================================

-- Ensure staff (owner, administrator, receptionist) can manage approved FAQ KB
drop policy if exists "staff_manage_faqs" on public.approved_faq_knowledge_base;
create policy "staff_manage_faqs"
  on public.approved_faq_knowledge_base for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- 1. WhatsApp Conversations (Human Handoff & Bot Pause State)
create table if not exists public.whatsapp_conversations (
  id uuid primary key default gen_random_uuid(),
  contact_hash text not null unique,
  contact_masked text not null,
  contact_e164 text not null,
  handoff_status text not null default 'BOT_ACTIVE'
    check (handoff_status in ('BOT_ACTIVE', 'HUMAN_HANDOFF', 'RESOLVED')),
  assigned_staff_id uuid references public.clinic_staff(id) on delete set null,
  handoff_requested_at timestamptz,
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wa_conversations_handoff_last
  on public.whatsapp_conversations (handoff_status, last_message_at desc);

drop trigger if exists trg_wa_conversations_updated_at on public.whatsapp_conversations;
create trigger trg_wa_conversations_updated_at
  before update on public.whatsapp_conversations
  for each row execute function public.set_updated_at();

alter table public.whatsapp_conversations enable row level security;

drop policy if exists "staff_manage_wa_conversations" on public.whatsapp_conversations;
create policy "staff_manage_wa_conversations"
  on public.whatsapp_conversations for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- 2. WhatsApp Conversation Messages (Minimal privacy-preserving logs)
create table if not exists public.whatsapp_conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.whatsapp_conversations(id) on delete cascade,
  direction text not null check (direction in ('INBOUND', 'OUTBOUND_BOT', 'OUTBOUND_HUMAN')),
  message_text text not null,
  classification text not null default 'FAQ'
    check (
      classification in (
        'FAQ',
        'MEDICAL_REFUSAL',
        'EMERGENCY_ESCALATION',
        'HANDOFF_REQUEST',
        'UNKNOWN_UNANSWERED',
        'PERSONAL_APPT_PRIVACY_GUARD',
        'HUMAN_AGENT_REPLY'
      )
    ),
  provider_message_id text,
  delivery_status text not null default 'LOGGED'
    check (delivery_status in ('LOGGED', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'PREVIEW_ONLY')),
  ai_provider text,
  created_at timestamptz not null default now()
);

create index if not exists idx_wa_conv_messages_conv_created
  on public.whatsapp_conversation_messages (conversation_id, created_at asc);

alter table public.whatsapp_conversation_messages enable row level security;

drop policy if exists "staff_manage_wa_conv_messages" on public.whatsapp_conversation_messages;
create policy "staff_manage_wa_conv_messages"
  on public.whatsapp_conversation_messages for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));

-- 3. Unanswered Question Log (For Admin KB Improvement)
create table if not exists public.assistant_unanswered_questions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.whatsapp_conversations(id) on delete set null,
  question_summary text not null,
  classification text not null default 'UNKNOWN',
  resolution_status text not null default 'OPEN'
    check (resolution_status in ('OPEN', 'ADDED_TO_FAQ', 'DISMISSED')),
  created_at timestamptz not null default now()
);

alter table public.assistant_unanswered_questions enable row level security;

drop policy if exists "staff_manage_unanswered_questions" on public.assistant_unanswered_questions;
create policy "staff_manage_unanswered_questions"
  on public.assistant_unanswered_questions for all
  using (public.current_staff_role() in ('owner', 'administrator', 'receptionist'))
  with check (public.current_staff_role() in ('owner', 'administrator', 'receptionist'));
