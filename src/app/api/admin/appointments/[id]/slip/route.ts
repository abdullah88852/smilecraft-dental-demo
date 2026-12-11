import { NextResponse, type NextRequest } from "next/server";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import { buildConfirmationSlipPdfBuffer } from "@/lib/documents/confirmationSlip";
import {
  issueVersionedConfirmationDocument,
  resolveRawTokenForSlip,
} from "@/lib/documents/verificationService";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffSession();
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { id } = await context.params;
  const { staff, adminDb } = session;
  const forceRegenerate = request.nextUrl.searchParams.get("regenerate") === "1";

  const [{ data: appt, error }, { data: clinicRow }] = await Promise.all([
    adminDb
      .from("appointments")
      .select(
        `
        *,
        patient:patients(full_name),
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(id, full_name, specialisation)
      `
      )
      .eq("id", id)
      .maybeSingle(),
    adminDb.from("clinic_configuration").select("*").eq("id", "default").maybeSingle(),
  ]);

  if (error || !appt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  if (staff.role === "dentist" && appt.assigned_dentist_id !== staff.linkedDentistId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  // Strictly block pending, cancelled, rejected, or unassigned appointments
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
          "Confirmation PDF slips can only be generated after an authorised admin approves the request and assigns dentist, confirmed date, time, and token.",
      },
      { status: 409 }
    );
  }

  const patientName = appt.patient?.full_name || "Registered Patient";

  // Reuse active document + token unless regenerating or revoked
  let documentNumber = "";
  let version = 1;
  let verificationCode = "";
  let rawToken: string | null = null;
  let generatedAt = new Date();

  if (!forceRegenerate) {
    const [{ data: activeToken }, { data: activeDoc }] = await Promise.all([
      adminDb
        .from("appointment_verification_tokens")
        .select("*")
        .eq("appointment_id", id)
        .eq("token_status", "ACTIVE")
        .maybeSingle(),
      adminDb
        .from("appointment_confirmation_documents")
        .select("*")
        .eq("appointment_id", id)
        .eq("generation_status", "GENERATED")
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (activeToken && activeDoc) {
      rawToken = resolveRawTokenForSlip(activeToken.encrypted_token);
      if (rawToken) {
        documentNumber = activeDoc.document_number;
        version = activeDoc.version;
        verificationCode = activeToken.verification_code;
        generatedAt = new Date(activeDoc.generated_at);
      }
    }
  }

  if (!rawToken) {
    if (staff.role === "dentist") {
      return NextResponse.json(
        { error: "Only clinic reception or administration can issue or regenerate slips." },
        { status: 403 }
      );
    }
    const issued = await issueVersionedConfirmationDocument({
      adminDb,
      appointmentId: id,
      bookingRef: appt.booking_ref,
      patientName,
      assignedDentistId: appt.assigned_dentist_id,
      confirmedDate: appt.confirmed_date,
      confirmedTimeIst: appt.confirmed_time_ist,
      tokenNumber: appt.token_number,
      staffId: staff.id,
      supersedeReason: forceRegenerate
        ? "Re-issued replacement confirmation slip by clinic staff"
        : undefined,
    });
    documentNumber = issued.document.document_number;
    version = issued.document.version;
    verificationCode = issued.tokenRow.verification_code;
    rawToken = issued.rawToken;
    generatedAt = new Date(issued.document.generated_at);
  }

  const origin =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://smilecraft.dental";
  const verificationUrl = `${origin.replace(/\/$/, "")}/verify-appointment/${rawToken}`;

  const clinicName = clinicRow?.clinic_name || "SmileCraft Dental Studio";
  const clinicLocationLabel = [clinicRow?.address_line1, clinicRow?.city || "Hyderabad"]
    .filter(Boolean)
    .join(" • ");
  const contactParts = [
    clinicRow?.contact_phone ? `Phone: ${clinicRow.contact_phone}` : "Phone: Reception Desk",
    clinicRow?.contact_email ? clinicRow.contact_email : null,
  ].filter(Boolean);

  const pdfBytes = await buildConfirmationSlipPdfBuffer({
    clinicName,
    clinicLocationLabel: clinicLocationLabel || "Hyderabad, India",
    clinicContactLabel: contactParts.join(" | "),
    bookingRef: appt.booking_ref,
    documentNumber,
    version,
    patientName,
    preferredDentistLabel: appt.preferred_dentist_label || "Any Available Dentist",
    assignedDentistName: appt.assigned_dentist?.full_name || "Clinic Dentist",
    assignedDentistSpecialisation:
      appt.assigned_dentist?.specialisation || "Dental Care",
    confirmedDate: appt.confirmed_date,
    confirmedTimeIst: appt.confirmed_time_ist,
    tokenNumber: appt.token_number,
    estimatedWaitMinutes: appt.estimated_wait_minutes ?? null,
    verificationCode,
    verificationUrl,
    generatedAt,
  });

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: forceRegenerate ? "CONFIRMATION_SLIP_REGENERATED" : "CONFIRMATION_SLIP_DOWNLOADED",
    entityType: "appointment_confirmation_documents",
    entityId: documentNumber,
    details: { appointmentId: id, bookingRef: appt.booking_ref, version },
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${documentNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
