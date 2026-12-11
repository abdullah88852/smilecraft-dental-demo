import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import {
  issueVersionedConfirmationDocument,
  revokeAppointmentDocumentsAndTokens,
  verifyPublicQrToken,
} from "@/lib/documents/verificationService";

const DocumentAdminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("verify_lookup"),
    query: z.string().trim().min(3).max(200),
    markCheckedVerified: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("revoke"),
    appointmentId: z.string().uuid(),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal("regenerate"),
    appointmentId: z.string().uuid(),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await requireStaffSession([
    "owner",
    "administrator",
    "receptionist",
  ]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = DocumentAdminActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const { staff, adminDb } = session;
  const input = parsed.data;

  if (input.action === "verify_lookup") {
    const q = input.query.trim();

    // If staff pasted full URL or opaque token
    const urlTokenMatch = /\/verify-appointment\/([A-Za-z0-9_-]+)/.exec(q);
    if (urlTokenMatch || (q.length >= 24 && !q.startsWith("SC-") && !q.startsWith("SCQR-"))) {
      const rawToken = urlTokenMatch ? urlTokenMatch[1] : q;
      const result = await verifyPublicQrToken(rawToken);
      return NextResponse.json({ ok: true, verification: result });
    }

    // Search by booking_ref (SC-...) or verification_code (SCQR-...)
    let appointmentId: string | null = null;
    if (q.toUpperCase().startsWith("SCQR-")) {
      const { data: tok } = await adminDb
        .from("appointment_verification_tokens")
        .select("appointment_id")
        .ilike("verification_code", q)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      appointmentId = tok?.appointment_id ?? null;
    } else {
      const { data: apptRow } = await adminDb
        .from("appointments")
        .select("id")
        .ilike("booking_ref", q)
        .maybeSingle();
      appointmentId = apptRow?.id ?? null;
    }

    if (!appointmentId) {
      return NextResponse.json(
        { error: `No appointment or verification code found matching "${q}".` },
        { status: 404 }
      );
    }

    const { data: appt } = await adminDb
      .from("appointments")
      .select(
        `
        *,
        patient:patients(full_name, mobile_e164, age, gender),
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name, specialisation),
        documents:appointment_confirmation_documents(*),
        tokens:appointment_verification_tokens(id, verification_code, token_status, expires_at, verified_at, revocation_reason)
      `
      )
      .eq("id", appointmentId)
      .maybeSingle();

    if (!appt) {
      return NextResponse.json({ error: "Appointment record not found." }, { status: 404 });
    }

    const activeToken = (appt.tokens ?? []).find(
      (t: { token_status: string }) => t.token_status === "ACTIVE"
    );

    if (input.markCheckedVerified && activeToken) {
      await adminDb
        .from("appointment_verification_tokens")
        .update({
          verified_at: new Date().toISOString(),
          verified_by: staff.id,
        })
        .eq("id", activeToken.id);

      await writeAuditLog({
        adminDb,
        actorStaffId: staff.id,
        actorRole: staff.role,
        action: "QR_VERIFICATION_CONFIRMED_AT_DESK",
        entityType: "appointment_verification_tokens",
        entityId: activeToken.id,
        details: { bookingRef: appt.booking_ref },
      });
    }

    return NextResponse.json({ ok: true, appointmentRecord: appt });
  }

  if (input.action === "revoke") {
    const { data: appt } = await adminDb
      .from("appointments")
      .select("id, booking_ref")
      .eq("id", input.appointmentId)
      .maybeSingle();

    if (!appt) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    await revokeAppointmentDocumentsAndTokens({
      adminDb,
      appointmentId: appt.id,
      reason: input.reason,
    });

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "CONFIRMATION_DOCUMENT_REVOKED",
      entityType: "appointment_confirmation_documents",
      entityId: appt.id,
      details: { bookingRef: appt.booking_ref, reason: input.reason },
    });

    return NextResponse.json({ ok: true });
  }

  // Regenerate confirmation document for confirmed appointment
  const { data: appt } = await adminDb
    .from("appointments")
    .select("*, patient:patients(full_name)")
    .eq("id", input.appointmentId)
    .maybeSingle();

  if (
    !appt ||
    !["CONFIRMED", "COMPLETED"].includes(appt.status) ||
    !appt.assigned_dentist_id ||
    !appt.confirmed_date ||
    !appt.confirmed_time_ist ||
    !appt.token_number
  ) {
    return NextResponse.json(
      { error: "Only approved appointments with assigned dentist, date, time, and token can issue new documents." },
      { status: 409 }
    );
  }

  const issued = await issueVersionedConfirmationDocument({
    adminDb,
    appointmentId: appt.id,
    bookingRef: appt.booking_ref,
    patientName: appt.patient?.full_name || "Patient",
    assignedDentistId: appt.assigned_dentist_id,
    confirmedDate: appt.confirmed_date,
    confirmedTimeIst: appt.confirmed_time_ist,
    tokenNumber: appt.token_number,
    staffId: staff.id,
    supersedeReason: "Re-generated new confirmation slip by clinic staff",
  });

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "CONFIRMATION_DOCUMENT_REGENERATED",
    entityType: "appointment_confirmation_documents",
    entityId: issued.document.document_number,
    details: { bookingRef: appt.booking_ref, version: issued.document.version },
  });

  return NextResponse.json({ ok: true, document: issued.document });
}
