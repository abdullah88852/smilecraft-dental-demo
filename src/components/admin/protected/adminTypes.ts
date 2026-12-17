import type { StaffRole } from "@/lib/auth/staffSession";

export type AdminModuleKey =
  | "overview"
  | "appointments"
  | "patients"
  | "dentists"
  | "queue"
  | "documents"
  | "whatsapp"
  | "followups"
  | "assistant"
  | "payments"
  | "settings";

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  linkedDentistId: string | null;
}

export interface DbPatient {
  id: string;
  full_name: string;
  age: number | null;
  gender: string | null;
  mobile_e164: string;
  email: string | null;
  is_minor: boolean | null;
  guardian_name: string | null;
  guardian_verified: boolean;
  created_at: string;
}

export interface DbDentist {
  id: string;
  slug: string;
  full_name: string;
  specialisation: string;
  qualification_summary: string;
  bio: string;
  photo_url: string | null;
  languages: string[];
  is_active: boolean;
  accepting_requests: boolean;
  default_slot_minutes: number;
}

export interface DbDentistSchedule {
  id: string;
  dentist_id: string;
  day_of_week: number;
  is_working_day: boolean;
  start_time_ist: string;
  end_time_ist: string;
}

export interface DbScheduleException {
  id: string;
  dentist_id: string | null;
  exception_date: string;
  exception_type: "holiday" | "blocked_slot" | "custom_hours";
  start_time_ist: string | null;
  end_time_ist: string | null;
  reason: string | null;
}

export interface DbAppointment {
  id: string;
  booking_ref: string;
  patient_id: string;
  preferred_dentist_id: string | null;
  preferred_dentist_label: string;
  assigned_dentist_id: string | null;
  requested_date: string;
  confirmed_date: string | null;
  confirmed_time_ist: string | null;
  duration_minutes: number;
  token_number: number | null;
  estimated_wait_minutes: number | null;
  status:
    | "PENDING"
    | "CLARIFICATION_REQUESTED"
    | "CONFIRMED"
    | "REJECTED"
    | "CANCELLED"
    | "COMPLETED"
    | "NO_SHOW";
  queue_status:
    | "NOT_CHECKED_IN"
    | "WAITING"
    | "ARRIVED"
    | "IN_CONSULTATION"
    | "COMPLETED"
    | "SKIPPED";
  requires_reception_verification: boolean;
  admin_notes: string | null;
  clarification_note: string | null;
  rejection_reason: string | null;
  cancellation_reason: string | null;
  created_at: string;
  patient?: DbPatient;
  assigned_dentist?: { id: string; full_name: string; specialisation: string } | null;
  preferred_dentist?: { id: string; full_name: string; specialisation: string } | null;
  confirmation_documents?: Array<{
    id: string;
    document_number: string;
    version: number;
    generation_status: string;
    generated_at: string;
  }>;
  verification_token?:
    | Array<{ verification_code: string; expires_at: string; verified_at: string | null }>
    | { verification_code: string; expires_at: string; verified_at: string | null }
    | null;
  consent_records?: Array<{
    whatsapp_updates_consent: boolean;
    post_visit_followup_consent: boolean;
    recorded_at: string;
  }>;
}

export interface DbPaymentRecord {
  id: string;
  appointment_id: string;
  patient_id: string;
  payment_model: string;
  total_amount: number;
  amount_paid: number;
  refunded_amount: number;
  outstanding_balance: number;
  payment_method: "Cash" | "UPI" | "Card" | "Other" | null;
  payment_date: string | null;
  receipt_number?: string | null;
  reference_number: string | null;
  payment_status: "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";
  adjustment_reason?: string | null;
  notes: string | null;
  created_at: string;
  appointment?: { booking_ref: string; status: string; confirmed_date: string | null };
  patient?: { full_name: string; mobile_e164: string };
}

export interface DbNotificationJob {
  id: string;
  appointment_id: string;
  job_type: string;
  scheduled_for: string;
  status: string;
  template_name: string | null;
  provider_message_id: string | null;
  pdf_attached?: boolean;
  last_error?: string | null;
  payload_preview: string;
}

export interface DbNotificationLog {
  id: string;
  appointment_id: string | null;
  recipient_masked: string;
  delivery_status: string;
  raw_status?: string | null;
  event_direction?: string;
  pdf_attached?: boolean;
  error_detail?: string | null;
  payload_summary: string | null;
  logged_at: string;
}

export interface DbFollowUpSchedule {
  id: string;
  appointment_id: string;
  patient_id: string;
  dentist_id: string | null;
  scheduled_date: string;
  scheduled_time_ist: string;
  follow_up_reason: string;
  template_name?: string;
  message_preview?: string | null;
  requires_consent_verified: boolean;
  status: string;
}

export interface ClinicOpeningHourRow {
  day: string;
  time: string;
  closed?: boolean;
}

export interface DbClinicConfiguration {
  clinic_name: string;
  tagline: string;
  contact_phone: string | null;
  whatsapp_number: string | null;
  contact_email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  opening_hours?: ClinicOpeningHourRow[];
  default_slot_minutes: number;
  reminder_lead_minutes: number;
  follow_up_enabled: boolean;
  configured_consultation_fee?: number | null;
}

export interface DbPaymentHistoryLog {
  id: string;
  payment_id: string;
  appointment_id: string;
  action_type: string;
  previous_total_amount: number | null;
  new_total_amount: number | null;
  previous_amount_paid: number | null;
  new_amount_paid: number | null;
  previous_status: string | null;
  new_status: string;
  payment_method: string | null;
  receipt_number: string | null;
  reason: string | null;
  created_at: string;
}

export interface DbPaymentReports {
  collectedToday: number;
  totalNetCollected: number;
  outstandingTotal: number;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  refundedCount: number;
  methodBreakdown: Array<{ method: string; amount: number; count: number }>;
  dailyReport: Array<{
    dateIso: string;
    collected: number;
    refunded: number;
    count: number;
  }>;
}

export interface DbFaqEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
  keywords: string[];
  sort_order: number;
  is_published: boolean;
}

export interface DbWaMessage {
  id: string;
  conversation_id: string;
  direction: "INBOUND" | "OUTBOUND_BOT" | "OUTBOUND_HUMAN";
  message_text: string;
  classification: string;
  delivery_status: string;
  ai_provider: string | null;
  created_at: string;
}

export interface DbWaConversation {
  id: string;
  contact_masked: string;
  handoff_status: "BOT_ACTIVE" | "HUMAN_HANDOFF" | "RESOLVED";
  last_message_at: string;
  last_message_preview: string | null;
  messages?: DbWaMessage[];
}

export interface DbUnansweredQuestion {
  id: string;
  question_summary: string;
  classification: string;
  resolution_status: "OPEN" | "ADDED_TO_FAQ" | "DISMISSED";
  created_at: string;
}

export interface AdminDashboardSnapshot {
  staff: StaffProfile;
  todayIst: string;
  stats: {
    total: number;
    today: number;
    pending: number;
    overduePending?: number;
    confirmed: number;
    arrivedToday: number;
    cancelled: number;
    completed: number;
    noShow: number;
  };
  appointments: DbAppointment[];
  patients: DbPatient[];
  dentists: DbDentist[];
  schedules: DbDentistSchedule[];
  exceptions: DbScheduleException[];
  notificationJobs: DbNotificationJob[];
  notificationLogs: DbNotificationLog[];
  followUps: DbFollowUpSchedule[];
  payments: DbPaymentRecord[];
  paymentHistory?: DbPaymentHistoryLog[];
  paymentReports?: DbPaymentReports;
  clinicConfig: DbClinicConfiguration | null;
  auditLogs: Array<{
    id: string;
    actor_role: string | null;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }>;
  whatsappStatus?: {
    connected: boolean;
    missingEnv: string[];
    templates: Record<string, string>;
    reminderLeadMinutes: number;
  };
  faqs?: DbFaqEntry[];
  conversations?: DbWaConversation[];
  unansweredQuestions?: DbUnansweredQuestion[];
  aiAssistantStatus?: {
    configured: boolean;
    provider: "gemini" | "openai" | "none";
    model: string | null;
    missingEnv: string[];
  };
}
