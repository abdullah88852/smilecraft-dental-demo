import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth/staffSession";
import { getTodayIstDateIso } from "@/lib/timezone/ist";
import {
  getMissingWhatsAppEnvVars,
  getWhatsAppServerConfig,
  isWhatsAppCloudConfigured,
} from "@/lib/whatsapp/cloudApi";
import { getAiProviderStatus } from "@/lib/whatsapp/assistantEngine";

export async function GET() {
  const session = await requireStaffSession();
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { staff, adminDb } = session;
  const todayIst = getTodayIstDateIso();

  let apptQuery = adminDb
    .from("appointments")
    .select(
      `
      *,
      patient:patients(*),
      preferred_dentist:dentists!appointments_preferred_dentist_id_fkey(id, full_name, specialisation),
      assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(id, full_name, specialisation),
      confirmation_documents:appointment_confirmation_documents(*),
      verification_token:appointment_verification_tokens(id, verification_code, token_status, expires_at, verified_at, created_at),
      consent_records:communication_consent_records(whatsapp_updates_consent, post_visit_followup_consent, recorded_at)
    `
    )
    .order("created_at", { ascending: false });

  if (staff.role === "dentist" && staff.linkedDentistId) {
    apptQuery = apptQuery.eq("assigned_dentist_id", staff.linkedDentistId);
  }

  const [
    { data: appointments, error: apptErr },
    { data: patients },
    { data: dentists },
    { data: schedules },
    { data: exceptions },
    { data: notificationJobs },
    { data: notificationLogs },
    { data: followUps },
    { data: payments },
    { data: clinicConfigRow },
    { data: auditLogs },
    { data: faqs },
    { data: conversations },
    { data: unansweredQuestions },
    { data: paymentHistory },
  ] = await Promise.all([
    apptQuery,
    adminDb.from("patients").select("*").order("created_at", { ascending: false }),
    adminDb.from("dentists").select("*").order("id"),
    adminDb.from("dentist_schedules").select("*").order("day_of_week"),
    adminDb
      .from("dentist_schedule_exceptions")
      .select("*")
      .order("exception_date", { ascending: true }),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("notification_jobs")
          .select("*")
          .order("scheduled_for", { ascending: false })
          .limit(100),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("notification_delivery_logs")
          .select("*")
          .order("logged_at", { ascending: false })
          .limit(100),
    adminDb
      .from("follow_up_schedules")
      .select("*")
      .order("scheduled_date", { ascending: true }),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("payment_records")
          .select("*, appointment:appointments(booking_ref, status, confirmed_date), patient:patients(full_name, mobile_e164)")
          .order("created_at", { ascending: false }),
    adminDb.from("clinic_configuration").select("*").eq("id", "default").maybeSingle(),
    staff.role === "owner" || staff.role === "administrator"
      ? adminDb
          .from("admin_audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] }),
    adminDb
      .from("approved_faq_knowledge_base")
      .select("*")
      .order("sort_order", { ascending: true }),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("whatsapp_conversations")
          .select("*, messages:whatsapp_conversation_messages(*)")
          .order("last_message_at", { ascending: false })
          .limit(50),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("assistant_unanswered_questions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(60),
    staff.role === "dentist"
      ? Promise.resolve({ data: [] })
      : adminDb
          .from("payment_history_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
  ]);

  if (apptErr) {
    return NextResponse.json({ error: apptErr.message }, { status: 500 });
  }

  const rows = appointments ?? [];
  const dentistPatientIds = new Set(rows.map((r) => r.patient_id));
  const dentistApptIds = new Set(rows.map((r) => r.id));

  const scopedPatients =
    staff.role === "dentist"
      ? (patients ?? []).filter((p) => dentistPatientIds.has(p.id))
      : (patients ?? []);

  const scopedFollowUps =
    staff.role === "dentist"
      ? (followUps ?? []).filter(
          (f) =>
            (staff.linkedDentistId && f.dentist_id === staff.linkedDentistId) ||
            dentistApptIds.has(f.appointment_id)
        )
      : (followUps ?? []);

  const stats = {
    total: rows.length,
    today: rows.filter(
      (r) =>
        (r.confirmed_date === todayIst || r.requested_date === todayIst) &&
        r.status !== "CANCELLED" &&
        r.status !== "REJECTED"
    ).length,
    pending: rows.filter(
      (r) => r.status === "PENDING" || r.status === "CLARIFICATION_REQUESTED"
    ).length,
    overduePending: rows.filter(
      (r) =>
        (r.status === "PENDING" || r.status === "CLARIFICATION_REQUESTED") &&
        r.requested_date < todayIst
    ).length,
    confirmed: rows.filter((r) => r.status === "CONFIRMED").length,
    arrivedToday: rows.filter(
      (r) =>
        (r.confirmed_date === todayIst || (!r.confirmed_date && r.requested_date === todayIst)) &&
        r.queue_status === "ARRIVED"
    ).length,
    cancelled: rows.filter((r) => r.status === "CANCELLED").length,
    completed: rows.filter((r) => r.status === "COMPLETED").length,
    noShow: rows.filter((r) => r.status === "NO_SHOW").length,
  };

  const paymentRows = payments ?? [];
  const toIstDateKey = (iso: string) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(iso));

  let collectedToday = 0;
  let totalNetCollected = 0;
  let outstandingTotal = 0;
  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let refundedCount = 0;

  const methodMap = new Map<string, { amount: number; count: number }>([
    ["Cash", { amount: 0, count: 0 }],
    ["UPI", { amount: 0, count: 0 }],
    ["Card", { amount: 0, count: 0 }],
    ["Other", { amount: 0, count: 0 }],
  ]);
  const dailyMap = new Map<
    string,
    { collected: number; refunded: number; count: number }
  >();

  for (const p of paymentRows) {
    const paidAmt = Number(p.amount_paid || 0);
    const refundAmt = Number(p.refunded_amount || 0);
    const netAmt = Math.max(paidAmt - refundAmt, 0);
    const outAmt = Number(p.outstanding_balance ?? 0);

    totalNetCollected += netAmt;
    if (p.payment_status !== "REFUNDED") {
      outstandingTotal += outAmt;
    }
    if (p.payment_status === "PAID") paidCount++;
    else if (p.payment_status === "PARTIAL") partialCount++;
    else if (p.payment_status === "UNPAID") unpaidCount++;
    else if (p.payment_status === "REFUNDED") refundedCount++;

    if (p.payment_date && (paidAmt > 0 || refundAmt > 0)) {
      const dateKey = toIstDateKey(p.payment_date);
      if (dateKey === todayIst) {
        collectedToday += netAmt;
      }
      const prevDay = dailyMap.get(dateKey) ?? {
        collected: 0,
        refunded: 0,
        count: 0,
      };
      dailyMap.set(dateKey, {
        collected: prevDay.collected + netAmt,
        refunded: prevDay.refunded + refundAmt,
        count: prevDay.count + 1,
      });

      const methodKey = p.payment_method || "Other";
      const prevM = methodMap.get(methodKey) ?? { amount: 0, count: 0 };
      methodMap.set(methodKey, {
        amount: prevM.amount + netAmt,
        count: prevM.count + 1,
      });
    }
  }

  const paymentReports = {
    collectedToday,
    totalNetCollected,
    outstandingTotal,
    paidCount,
    partialCount,
    unpaidCount,
    refundedCount,
    methodBreakdown: Array.from(methodMap.entries()).map(([method, v]) => ({
      method,
      amount: v.amount,
      count: v.count,
    })),
    dailyReport: Array.from(dailyMap.entries())
      .map(([dateIso, v]) => ({
        dateIso,
        collected: v.collected,
        refunded: v.refunded,
        count: v.count,
      }))
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso)),
  };

  return NextResponse.json({
    staff,
    todayIst,
    stats,
    appointments: rows,
    patients: scopedPatients,
    dentists: dentists ?? [],
    schedules: schedules ?? [],
    exceptions: exceptions ?? [],
    notificationJobs: notificationJobs ?? [],
    notificationLogs: notificationLogs ?? [],
    followUps: scopedFollowUps,
    payments: paymentRows,
    paymentHistory: paymentHistory ?? [],
    paymentReports,
    clinicConfig: clinicConfigRow ?? null,
    auditLogs: auditLogs ?? [],
    whatsappStatus: {
      connected: isWhatsAppCloudConfigured(),
      missingEnv: getMissingWhatsAppEnvVars(),
      templates: getWhatsAppServerConfig().templates,
      reminderLeadMinutes: 60,
    },
    faqs: faqs ?? [],
    conversations: conversations ?? [],
    unansweredQuestions: unansweredQuestions ?? [],
    aiAssistantStatus: getAiProviderStatus(),
  });
}
