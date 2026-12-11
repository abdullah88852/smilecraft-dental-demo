import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { checkRateLimit, rateLimitedResponse } from "@/lib/security/rateLimit";

const WithdrawSchema = z.object({
  bookingRef: z.string().trim().min(5).max(32),
  mobileNumber: z.string().trim().min(10).max(20),
  scope: z.enum(["followup_only", "all"]).optional().default("followup_only"),
});

function normalizeIndianPhoneE164(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

export async function POST(request: NextRequest) {
  const rateCheck = checkRateLimit(request, "public-consent-withdraw", 10, 60_000);
  if (!rateCheck.allowed) {
    return rateLimitedResponse(rateCheck.retryAfterSeconds);
  }

  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      {
        configured: false,
        error: "Supabase backend is not configured yet on this server.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = WithdrawSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid Booking Reference and registered +91 mobile number." },
      { status: 400 }
    );
  }

  const mobileE164 = normalizeIndianPhoneE164(parsed.data.mobileNumber);
  if (!mobileE164) {
    return NextResponse.json(
      { error: "Invalid 10-digit Indian mobile number." },
      { status: 400 }
    );
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: appt } = await adminDb
    .from("appointments")
    .select(
      `
      id,
      booking_ref,
      status,
      queue_status,
      patient_id,
      patient:patients(mobile_e164)
    `
    )
    .ilike("booking_ref", parsed.data.bookingRef)
    .maybeSingle();

  const patient = Array.isArray(appt?.patient) ? appt?.patient[0] : appt?.patient;
  if (!appt || !patient || patient.mobile_e164 !== mobileE164) {
    return NextResponse.json(
      { error: "No matching appointment found for that reference and mobile number." },
      { status: 404 }
    );
  }

  const { data: latestConsent } = await adminDb
    .from("communication_consent_records")
    .select("whatsapp_updates_consent, post_visit_followup_consent")
    .eq("patient_id", appt.patient_id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextWhatsappUpdatesConsent =
    parsed.data.scope === "all"
      ? false
      : Boolean(latestConsent?.whatsapp_updates_consent ?? true);
  const nextFollowupConsent = false;

  const { error: insertConsentErr } = await adminDb
    .from("communication_consent_records")
    .insert({
      patient_id: appt.patient_id,
      appointment_id: appt.id,
      whatsapp_updates_consent: nextWhatsappUpdatesConsent,
      post_visit_followup_consent: nextFollowupConsent,
      consent_source:
        parsed.data.scope === "all"
          ? "patient_portal_withdraw_all"
          : "patient_portal_withdraw_followup",
    });

  if (insertConsentErr) {
    return NextResponse.json(
      { error: insertConsentErr.message || "Unable to update consent preference." },
      { status: 500 }
    );
  }

  // Cancel all pending post-visit follow-up schedules for this patient immediately
  const { data: cancelledSchedules } = await adminDb
    .from("follow_up_schedules")
    .update({
      status: "CANCELLED",
      requires_consent_verified: false,
    })
    .eq("patient_id", appt.patient_id)
    .eq("status", "SCHEDULED")
    .select("id");

  const jobTypesToCancel =
    parsed.data.scope === "all"
      ? ["POST_VISIT_FOLLOWUP", "REMINDER_60_MIN", "APPOINTMENT_CONFIRMATION"]
      : ["POST_VISIT_FOLLOWUP"];

  const { data: cancelledJobs } = await adminDb
    .from("notification_jobs")
    .update({
      status: "CANCELLED",
      last_error: "Cancelled upon patient consent withdrawal via confirmation portal.",
    })
    .eq("patient_id", appt.patient_id)
    .in("job_type", jobTypesToCancel)
    .in("status", ["QUEUED", "DUE"])
    .select("id");

  await adminDb.from("appointment_status_history").insert({
    appointment_id: appt.id,
    previous_status: appt.status,
    new_status: appt.status,
    previous_queue_status: appt.queue_status,
    new_queue_status: appt.queue_status,
    note:
      parsed.data.scope === "all"
        ? "Patient withdrew all WhatsApp communication & follow-up consent via public portal."
        : "Patient withdrew optional post-visit WhatsApp follow-up consent; pending follow-up jobs cancelled.",
  });

  return NextResponse.json({
    ok: true,
    scope: parsed.data.scope,
    whatsappOptedIn: nextWhatsappUpdatesConsent,
    postVisitFollowupOptedIn: nextFollowupConsent,
    cancelledFollowupSchedules: cancelledSchedules?.length ?? 0,
    cancelledNotificationJobs: cancelledJobs?.length ?? 0,
    message:
      parsed.data.scope === "all"
        ? "All WhatsApp appointment reminders and optional follow-ups have been withdrawn and pending jobs cancelled."
        : "Optional post-visit follow-up consent has been withdrawn and any scheduled follow-ups have been cancelled.",
  });
}
