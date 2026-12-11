import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import { formatTime24To12Ist } from "@/lib/timezone/ist";
import {
  getWhatsAppServerConfig,
  isWhatsAppCloudConfigured,
  sendWhatsAppTemplateMessage,
} from "@/lib/whatsapp/cloudApi";
import { maskPhoneNumber } from "@/lib/whatsapp/automationService";

/**
 * Authorized Server Worker for 60-minute Pre-Appointment IST Reminders & Scheduled Follow-Ups.
 * Can be invoked by cron via `Authorization: Bearer $CRON_SECRET` OR by Owner/Administrator in `/admin`.
 */
export async function POST(request: NextRequest) {
  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      { connected: false, error: "Supabase backend not configured." },
      { status: 503 }
    );
  }

  const cronSecret = process.env.CRON_SECRET?.trim() || "";
  const authHeader = request.headers.get("authorization") || "";
  const isValidCron =
    Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

  let actorStaffId: string | null = null;
  let actorRole: string | null = "cron_worker";

  if (!isValidCron) {
    const session = await requireStaffSession(["owner", "administrator", "receptionist"]);
    if (!session.ok) {
      return NextResponse.json({ error: session.error }, { status: session.status });
    }
    actorStaffId = session.staff.id;
    actorRole = session.staff.role;
  }

  if (!isWhatsAppCloudConfigured()) {
    return NextResponse.json({
      ok: true,
      connected: false,
      processed: 0,
      message:
        "Meta WhatsApp Business Cloud API credentials are not configured. No messages sent (Not Connected).",
    });
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const nowIso = new Date().toISOString();
  const waCfg = getWhatsAppServerConfig();

  const { data: dueJobs } = await adminDb
    .from("notification_jobs")
    .select(
      `
      *,
      patient:patients(full_name, mobile_e164),
      appointment:appointments(
        id,
        booking_ref,
        status,
        confirmed_date,
        confirmed_time_ist,
        token_number,
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name)
      )
    `
    )
    .in("job_type", ["REMINDER_60_MIN", "POST_VISIT_FOLLOWUP"])
    .in("status", ["QUEUED", "FAILED"])
    .lt("retry_count", 3)
    .lte("scheduled_for", nowIso)
    .limit(50);

  let sent = 0;
  let failed = 0;
  let cancelled = 0;

  for (const job of dueJobs ?? []) {
    const appt = Array.isArray(job.appointment)
      ? job.appointment[0]
      : job.appointment;
    const patient = Array.isArray(job.patient) ? job.patient[0] : job.patient;

    if (!appt || !patient) {
      await adminDb
        .from("notification_jobs")
        .update({ status: "CANCELLED", last_error: "Missing parent appointment/patient." })
        .eq("id", job.id);
      cancelled++;
      continue;
    }

    const expectedApptStatus =
      job.job_type === "REMINDER_60_MIN" ? "CONFIRMED" : "COMPLETED";
    if (appt.status !== expectedApptStatus) {
      await adminDb
        .from("notification_jobs")
        .update({
          status: "CANCELLED",
          last_error: `Suppressed because appointment status is ${appt.status}.`,
        })
        .eq("id", job.id);
      cancelled++;
      continue;
    }

    // Re-check latest consent dynamically before dispatching
    const { data: consent } = await adminDb
      .from("communication_consent_records")
      .select("whatsapp_updates_consent, post_visit_followup_consent")
      .eq("patient_id", job.patient_id)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const consentAllowed =
      job.job_type === "REMINDER_60_MIN"
        ? Boolean(consent?.whatsapp_updates_consent)
        : Boolean(consent?.post_visit_followup_consent);

    if (!consentAllowed) {
      await adminDb
        .from("notification_jobs")
        .update({ status: "SKIPPED_NO_CONSENT", consent_verified: false })
        .eq("id", job.id);
      cancelled++;
      continue;
    }

    const assignedDentist = Array.isArray(appt.assigned_dentist)
      ? appt.assigned_dentist[0]
      : appt.assigned_dentist;

    const sendRes = await sendWhatsAppTemplateMessage({
      toE164: patient.mobile_e164,
      templateName:
        job.template_name ||
        (job.job_type === "REMINDER_60_MIN"
          ? waCfg.templates.reminder
          : waCfg.templates.followup),
      bodyParameters:
        job.job_type === "REMINDER_60_MIN"
          ? [
              patient.full_name,
              appt.booking_ref,
              assignedDentist?.full_name || "Clinic Dentist",
              appt.confirmed_date || "",
              `${formatTime24To12Ist(appt.confirmed_time_ist)} IST`,
              `Token #${appt.token_number ?? "-"}`,
            ]
          : [patient.full_name, assignedDentist?.full_name || "Clinic Dentist", job.payload_preview],
    });

    if (sendRes.ok) {
      await adminDb
        .from("notification_jobs")
        .update({
          status: "SENT",
          provider_message_id: sendRes.messageId,
          last_error: null,
        })
        .eq("id", job.id);
      sent++;
    } else {
      await adminDb
        .from("notification_jobs")
        .update({
          status: "FAILED",
          retry_count: (job.retry_count ?? 0) + 1,
          next_retry_at: new Date(Date.now() + 5 * 60_000).toISOString(),
          last_error: sendRes.error,
        })
        .eq("id", job.id);
      failed++;
    }

    await adminDb.from("notification_delivery_logs").insert({
      notification_job_id: job.id,
      appointment_id: appt.id,
      recipient_masked: maskPhoneNumber(patient.mobile_e164),
      delivery_status: sendRes.ok ? "SENT" : "FAILED",
      raw_status: sendRes.ok ? "WORKER_SENT" : "WORKER_FAILED",
      provider_message_id: sendRes.ok ? sendRes.messageId : null,
      error_detail: sendRes.ok ? null : sendRes.error,
      payload_summary: `${job.job_type} execution result`,
    });
  }

  await writeAuditLog({
    adminDb,
    actorStaffId,
    actorRole,
    action: "WHATSAPP_REMINDER_WORKER_RUN",
    entityType: "notification_jobs",
    entityId: "batch",
    details: { sent, failed, cancelled },
  });

  return NextResponse.json({
    ok: true,
    connected: true,
    sent,
    failed,
    cancelled,
  });
}
