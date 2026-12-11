import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { formatTime24To12Ist } from "@/lib/timezone/ist";
import { resolveRawTokenForSlip } from "@/lib/documents/verificationService";
import { checkRateLimit, rateLimitedResponse } from "@/lib/security/rateLimit";

const LookupSchema = z.object({
  bookingRef: z.string().trim().min(5).max(32),
  mobileNumber: z.string().trim().min(10).max(20),
});

function normalizeIndianPhoneE164(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

export async function POST(request: NextRequest) {
  const rateCheck = checkRateLimit(request, "public-confirmation-lookup", 20, 60_000);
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

  const parsed = LookupSchema.safeParse(body);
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
      requested_date,
      preferred_dentist_label,
      confirmed_date,
      confirmed_time_ist,
      token_number,
      estimated_wait_minutes,
      patient:patients(full_name, mobile_e164),
      assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name, specialisation),
      consent:communication_consent_records(whatsapp_updates_consent, post_visit_followup_consent),
      tokens:appointment_verification_tokens(verification_code, token_status, encrypted_token),
      docs:appointment_confirmation_documents(document_number, version, generation_status)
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

  const { data: clinicRow } = await adminDb
    .from("clinic_configuration")
    .select("whatsapp_cloud_enabled")
    .eq("id", "default")
    .maybeSingle();

  const isConfirmed =
    ["CONFIRMED", "COMPLETED"].includes(appt.status) &&
    Boolean(appt.confirmed_date && appt.confirmed_time_ist && appt.token_number);

  const consentArr = Array.isArray(appt.consent) ? appt.consent : [];
  const whatsappOptedIn = Boolean(consentArr[0]?.whatsapp_updates_consent);
  const postVisitFollowupOptedIn = Boolean(consentArr[0]?.post_visit_followup_consent);

  const activeToken = (appt.tokens ?? []).find(
    (t: { token_status: string }) => t.token_status === "ACTIVE"
  );
  const rawToken = isConfirmed && activeToken
    ? resolveRawTokenForSlip(activeToken.encrypted_token)
    : null;
  const activeDoc = (appt.docs ?? []).find(
    (d: { generation_status: string }) => d.generation_status === "GENERATED"
  );

  const assignedDentist = Array.isArray(appt.assigned_dentist)
    ? appt.assigned_dentist[0]
    : appt.assigned_dentist;

  return NextResponse.json({
    ok: true,
    bookingRef: appt.booking_ref,
    status: appt.status,
    isConfirmed,
    patientName: patient.full_name,
    preferredDentistLabel: appt.preferred_dentist_label,
    requestedDate: appt.requested_date,
    assignedDentistName: assignedDentist?.full_name || null,
    confirmedDate: appt.confirmed_date,
    confirmedTimeLabel: appt.confirmed_time_ist
      ? `${formatTime24To12Ist(appt.confirmed_time_ist)} IST`
      : null,
    tokenNumber: appt.token_number,
    estimatedWaitMinutes: appt.estimated_wait_minutes,
    paymentMode: "Payment at Clinic – No online payment required.",
    documentNumber: activeDoc?.document_number ?? null,
    verificationUrl: rawToken ? `/verify-appointment/${rawToken}` : null,
    whatsappDelivery: {
      patientOptedIn: whatsappOptedIn,
      postVisitFollowupOptedIn,
      cloudApiConfigured: Boolean(clinicRow?.whatsapp_cloud_enabled),
      summary: whatsappOptedIn
        ? clinicRow?.whatsapp_cloud_enabled
          ? "WhatsApp PDF confirmation delivery is active."
          : "You opted into WhatsApp updates. Cloud API delivery is pending configuration — use the secure on-screen PDF download below."
        : "WhatsApp updates were not opted into for automatic PDF delivery — secure on-screen PDF download is enabled below.",
    },
  });
}
