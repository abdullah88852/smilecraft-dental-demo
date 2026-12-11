import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import {
  computeSlipPayloadHmac,
  decryptVerificationToken,
  encryptVerificationToken,
  generateOpaqueVerificationToken,
  generateVerificationCode,
  hashVerificationToken,
} from "./confirmationSlip";
import { toIstDate } from "@/lib/timezone/ist";

export type VerificationOutcomeStatus =
  | "VALID"
  | "CANCELLED"
  | "REVOKED"
  | "EXPIRED"
  | "INVALID"
  | "UNCONFIGURED";

export interface PublicVerificationResult {
  outcome: VerificationOutcomeStatus;
  reason: string;
  record?: {
    bookingRef: string;
    patientDisplayName: string;
    assignedDentistName: string;
    assignedDentistSpecialisation: string;
    confirmedDate: string;
    confirmedTimeIst: string;
    tokenNumber: number | null;
    estimatedWaitMinutes: number | null;
    appointmentStatus: string;
    documentNumber: string | null;
    documentVersion: number | null;
    documentStatus: string | null;
    verificationCode: string;
    paymentMode: string;
    clinicName: string;
    integrityVerified: boolean;
  };
}

/**
 * Masks patient name slightly only if needed or returns clean full name without PII
 * like phone number, age, email, or medical history.
 */
function formatVerifiedPatientName(fullName: string): string {
  return fullName.trim();
}

/**
 * Issues a brand-new active QR verification token and confirmation document version,
 * automatically marking all prior versions & QR tokens as SUPERSEDED/REVOKED.
 */
export async function issueVersionedConfirmationDocument(params: {
  adminDb: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  appointmentId: string;
  bookingRef: string;
  patientName: string;
  assignedDentistId: string;
  confirmedDate: string;
  confirmedTimeIst: string;
  tokenNumber: number;
  staffId: string;
  supersedeReason?: string;
}) {
  const {
    adminDb,
    appointmentId,
    bookingRef,
    patientName,
    assignedDentistId,
    confirmedDate,
    confirmedTimeIst,
    tokenNumber,
    staffId,
    supersedeReason,
  } = params;

  const nowIso = new Date().toISOString();

  // 1. Revoke all previously ACTIVE verification tokens for this appointment
  await adminDb
    .from("appointment_verification_tokens")
    .update({
      token_status: "REVOKED",
      revoked_at: nowIso,
      revocation_reason: supersedeReason || "Superseded by new appointment confirmation",
    })
    .eq("appointment_id", appointmentId)
    .eq("token_status", "ACTIVE");

  // 2. Mark previous confirmation documents as SUPERSEDED
  const { data: prevDocs } = await adminDb
    .from("appointment_confirmation_documents")
    .select("id, version")
    .eq("appointment_id", appointmentId)
    .order("version", { ascending: false });

  await adminDb
    .from("appointment_confirmation_documents")
    .update({
      generation_status: "SUPERSEDED",
    })
    .eq("appointment_id", appointmentId)
    .eq("generation_status", "GENERATED");

  const nextVersion = ((prevDocs?.[0]?.version as number | undefined) ?? 0) + 1;
  const documentNumber = `SLIP-${bookingRef}-v${nextVersion}`;

  const rawToken = generateOpaqueVerificationToken();
  const verificationCode = generateVerificationCode();
  const tokenHash = hashVerificationToken(rawToken);
  const encryptedToken = encryptVerificationToken(rawToken);
  const payloadHmac = computeSlipPayloadHmac({
    appointmentId,
    bookingRef,
    patientName,
    assignedDentistId,
    confirmedDate,
    confirmedTimeIst,
    tokenNumber,
    version: nextVersion,
  });

  const expiresAt = new Date(
    toIstDate(confirmedDate, confirmedTimeIst).getTime() + 18 * 3600_000
  ).toISOString();

  // 3. Insert new confirmation document record
  const { data: docRow, error: docErr } = await adminDb
    .from("appointment_confirmation_documents")
    .insert({
      appointment_id: appointmentId,
      document_number: documentNumber,
      version: nextVersion,
      generation_status: "GENERATED",
      payload_hmac: payloadHmac,
      generated_by: staffId,
    })
    .select("*")
    .single();

  if (docErr || !docRow) {
    throw new Error(docErr?.message || "Failed to create confirmation document.");
  }

  // 4. Insert newly minted ACTIVE verification token bound to document & HMAC
  const { data: tokenRow, error: tokenErr } = await adminDb
    .from("appointment_verification_tokens")
    .insert({
      appointment_id: appointmentId,
      document_id: docRow.id,
      token_hash: tokenHash,
      verification_code: verificationCode,
      payload_hmac: payloadHmac,
      encrypted_token: encryptedToken,
      token_status: "ACTIVE",
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (tokenErr || !tokenRow) {
    throw new Error(tokenErr?.message || "Failed to create verification token.");
  }

  await adminDb
    .from("appointment_confirmation_documents")
    .update({ verification_token_id: tokenRow.id })
    .eq("id", docRow.id);

  return {
    document: docRow,
    tokenRow,
    rawToken,
  };
}

/**
 * Revokes active verification tokens & confirmation documents for an appointment.
 */
export async function revokeAppointmentDocumentsAndTokens(params: {
  adminDb: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  appointmentId: string;
  reason: string;
}) {
  const nowIso = new Date().toISOString();
  await Promise.all([
    params.adminDb
      .from("appointment_verification_tokens")
      .update({
        token_status: "REVOKED",
        revoked_at: nowIso,
        revocation_reason: params.reason,
      })
      .eq("appointment_id", params.appointmentId)
      .eq("token_status", "ACTIVE"),
    params.adminDb
      .from("appointment_confirmation_documents")
      .update({
        generation_status: "REVOKED",
        revoked_at: nowIso,
        revocation_reason: params.reason,
      })
      .eq("appointment_id", params.appointmentId)
      .eq("generation_status", "GENERATED"),
  ]);
}

/**
 * Recovers the opaque QR token for an ACTIVE verification token row safely on server.
 */
export function resolveRawTokenForSlip(encryptedToken: string | null | undefined): string | null {
  if (!encryptedToken) return null;
  return decryptVerificationToken(encryptedToken);
}

/**
 * Server-side public QR verification (NO sensitive phone/age/email exposed).
 */
export async function verifyPublicQrToken(
  rawToken: string
): Promise<PublicVerificationResult> {
  if (!hasServiceRoleConfig()) {
    return {
      outcome: "UNCONFIGURED",
      reason:
        "Supabase backend credentials are not connected yet on this server. Verification cannot query live clinic records until configured.",
    };
  }

  const trimmed = rawToken.trim();
  if (trimmed.length < 16 || trimmed.length > 200) {
    return {
      outcome: "INVALID",
      reason: "Verification token format is invalid.",
    };
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return {
      outcome: "UNCONFIGURED",
      reason: "Database client unavailable.",
    };
  }

  const tokenHash = hashVerificationToken(trimmed);
  const { data: tokenRow } = await adminDb
    .from("appointment_verification_tokens")
    .select(
      `
      id,
      appointment_id,
      document_id,
      verification_code,
      payload_hmac,
      token_status,
      expires_at,
      verified_at,
      revocation_reason,
      appointment:appointments(
        id,
        booking_ref,
        status,
        assigned_dentist_id,
        confirmed_date,
        confirmed_time_ist,
        token_number,
        estimated_wait_minutes,
        patient:patients(full_name),
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name, specialisation)
      )
    `
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!tokenRow || !tokenRow.appointment) {
    return {
      outcome: "INVALID",
      reason: "No matching confirmation record exists for this QR verification token.",
    };
  }

  const appt = Array.isArray(tokenRow.appointment)
    ? tokenRow.appointment[0]
    : tokenRow.appointment;
  const patient = Array.isArray(appt.patient) ? appt.patient[0] : appt.patient;
  const dentist = Array.isArray(appt.assigned_dentist)
    ? appt.assigned_dentist[0]
    : appt.assigned_dentist;

  const { data: docRow } = tokenRow.document_id
    ? await adminDb
        .from("appointment_confirmation_documents")
        .select("document_number, version, generation_status")
        .eq("id", tokenRow.document_id)
        .maybeSingle()
    : { data: null };

  const { data: clinicRow } = await adminDb
    .from("clinic_configuration")
    .select("clinic_name")
    .eq("id", "default")
    .maybeSingle();

  const liveHmacMatches =
    Boolean(appt.assigned_dentist_id && appt.confirmed_date && appt.confirmed_time_ist && appt.token_number) &&
    tokenRow.payload_hmac ===
      computeSlipPayloadHmac({
        appointmentId: appt.id,
        bookingRef: appt.booking_ref,
        patientName: patient?.full_name || "",
        assignedDentistId: appt.assigned_dentist_id,
        confirmedDate: appt.confirmed_date,
        confirmedTimeIst: appt.confirmed_time_ist,
        tokenNumber: appt.token_number,
        version: docRow?.version ?? 1,
      });

  const baseRecord = {
    bookingRef: appt.booking_ref,
    patientDisplayName: formatVerifiedPatientName(patient?.full_name || "Registered Patient"),
    assignedDentistName: dentist?.full_name || "Clinic Dentist",
    assignedDentistSpecialisation: dentist?.specialisation || "Dental Consultation",
    confirmedDate: appt.confirmed_date || "Unassigned",
    confirmedTimeIst: appt.confirmed_time_ist || "",
    tokenNumber: appt.token_number,
    estimatedWaitMinutes: appt.estimated_wait_minutes,
    appointmentStatus: appt.status,
    documentNumber: docRow?.document_number ?? null,
    documentVersion: docRow?.version ?? null,
    documentStatus: docRow?.generation_status ?? null,
    verificationCode: tokenRow.verification_code,
    paymentMode: "Pay at Clinic",
    clinicName: clinicRow?.clinic_name || "SmileCraft Dental Studio",
    integrityVerified: liveHmacMatches,
  };

  if (appt.status === "CANCELLED" || appt.status === "REJECTED") {
    return {
      outcome: "CANCELLED",
      reason: `Appointment ${appt.booking_ref} is ${appt.status}. This confirmation slip is cancelled and no longer valid for admission.`,
      record: baseRecord,
    };
  }

  if (
    tokenRow.token_status === "REVOKED" ||
    docRow?.generation_status === "REVOKED" ||
    docRow?.generation_status === "SUPERSEDED" ||
    !liveHmacMatches
  ) {
    return {
      outcome: "REVOKED",
      reason:
        tokenRow.revocation_reason ||
        "This confirmation slip has been superseded by a rescheduled appointment or revoked by clinic administration. Please request or download the latest slip.",
      record: baseRecord,
    };
  }

  if (!["CONFIRMED", "COMPLETED"].includes(appt.status)) {
    return {
      outcome: "INVALID",
      reason: "Pending appointments are not valid as confirmed visits.",
      record: baseRecord,
    };
  }

  if (tokenRow.token_status === "EXPIRED" || new Date(tokenRow.expires_at) < new Date()) {
    return {
      outcome: "EXPIRED",
      reason: "This confirmation token has expired after the scheduled appointment window.",
      record: baseRecord,
    };
  }

  return {
    outcome: "VALID",
    reason:
      "Verified live against the SmileCraft clinic database. Details displayed reflect the authoritative database record.",
    record: baseRecord,
  };
}
