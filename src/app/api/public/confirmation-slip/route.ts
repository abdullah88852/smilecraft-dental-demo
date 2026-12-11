import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { buildConfirmationSlipPdfBuffer } from "@/lib/documents/confirmationSlip";
import { resolveRawTokenForSlip } from "@/lib/documents/verificationService";
import { checkRateLimit, rateLimitedResponse } from "@/lib/security/rateLimit";

const SlipDownloadSchema = z.object({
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
  const rateCheck = checkRateLimit(request, "public-confirmation-slip", 15, 60_000);
  if (!rateCheck.allowed) {
    return rateLimitedResponse(rateCheck.retryAfterSeconds);
  }

  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      { error: "Supabase backend is not configured yet." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = SlipDownloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lookup credentials." }, { status: 400 });
  }

  const mobileE164 = normalizeIndianPhoneE164(parsed.data.mobileNumber);
  if (!mobileE164) {
    return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const [{ data: appt }, { data: clinicRow }] = await Promise.all([
    adminDb
      .from("appointments")
      .select(
        `
        *,
        patient:patients(full_name, mobile_e164),
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(id, full_name, specialisation)
      `
      )
      .ilike("booking_ref", parsed.data.bookingRef)
      .maybeSingle(),
    adminDb.from("clinic_configuration").select("*").eq("id", "default").maybeSingle(),
  ]);

  const patient = Array.isArray(appt?.patient) ? appt?.patient[0] : appt?.patient;
  if (!appt || !patient || patient.mobile_e164 !== mobileE164) {
    return NextResponse.json(
      { error: "Matching appointment not found." },
      { status: 404 }
    );
  }

  if (
    !["CONFIRMED", "COMPLETED"].includes(appt.status) ||
    !appt.assigned_dentist_id ||
    !appt.confirmed_date ||
    !appt.confirmed_time_ist ||
    !appt.token_number
  ) {
    return NextResponse.json(
      {
        error:
          "Confirmation slip is only available after clinic reception approves your request and assigns a slot.",
      },
      { status: 409 }
    );
  }

  const [{ data: activeToken }, { data: activeDoc }] = await Promise.all([
    adminDb
      .from("appointment_verification_tokens")
      .select("*")
      .eq("appointment_id", appt.id)
      .eq("token_status", "ACTIVE")
      .maybeSingle(),
    adminDb
      .from("appointment_confirmation_documents")
      .select("*")
      .eq("appointment_id", appt.id)
      .eq("generation_status", "GENERATED")
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const rawToken = resolveRawTokenForSlip(activeToken?.encrypted_token);
  if (!activeToken || !activeDoc || !rawToken) {
    return NextResponse.json(
      {
        error:
          "Active confirmation document is currently being prepared by clinic administration. Please contact reception.",
      },
      { status: 409 }
    );
  }

  const origin =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://smilecraft.dental";
  const verificationUrl = `${origin.replace(/\/$/, "")}/verify-appointment/${rawToken}`;

  const assignedDentist = Array.isArray(appt.assigned_dentist)
    ? appt.assigned_dentist[0]
    : appt.assigned_dentist;

  const pdfBytes = await buildConfirmationSlipPdfBuffer({
    clinicName: clinicRow?.clinic_name || "SmileCraft Dental Studio",
    clinicLocationLabel:
      [clinicRow?.address_line1, clinicRow?.city || "Hyderabad"]
        .filter(Boolean)
        .join(" • ") || "Hyderabad, India",
    clinicContactLabel: clinicRow?.contact_phone
      ? `Phone: ${clinicRow.contact_phone}`
      : "Phone: Reception Desk",
    bookingRef: appt.booking_ref,
    documentNumber: activeDoc.document_number,
    version: activeDoc.version,
    patientName: patient.full_name,
    preferredDentistLabel: appt.preferred_dentist_label || "Any Available Dentist",
    assignedDentistName: assignedDentist?.full_name || "Clinic Dentist",
    assignedDentistSpecialisation:
      assignedDentist?.specialisation || "Dental Care",
    confirmedDate: appt.confirmed_date,
    confirmedTimeIst: appt.confirmed_time_ist,
    tokenNumber: appt.token_number,
    estimatedWaitMinutes: appt.estimated_wait_minutes ?? null,
    verificationCode: activeToken.verification_code,
    verificationUrl,
    generatedAt: new Date(activeDoc.generated_at),
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${activeDoc.document_number}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
