import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import {
  formatTime24To12Ist,
  getIstDayOfWeek,
  getTodayIstDateIso,
  normalizeTimeToHHMMSS,
} from "@/lib/timezone/ist";
import { verifyServerSlotAvailability } from "@/lib/appointments/availabilityServer";
import { generateStatusTrackingToken } from "@/lib/security/trackingToken";
import { issueVersionedConfirmationDocument } from "@/lib/documents/verificationService";
import { orchestrateConfirmedAppointmentWhatsApp } from "@/lib/whatsapp/automationService";

function normalizeIndianPhoneE164(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  if (/^(\d)\1{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

function generateBookingRef(): string {
  const year = new Date().getUTCFullYear();
  return `SC-${year}-${crypto.randomInt(1000, 9999)}`;
}

async function getNextDailyClinicToken(
  adminDb: SupabaseClient,
  confirmedDate: string
): Promise<number> {
  const { data: tokenRows } = await adminDb
    .from("appointments")
    .select("token_number")
    .eq("confirmed_date", confirmedDate)
    .in("status", ["CONFIRMED", "COMPLETED"])
    .not("token_number", "is", null)
    .order("token_number", { ascending: false })
    .limit(1);

  return ((tokenRows?.[0]?.token_number as number | undefined) ?? 0) + 1;
}

const WalkInSchema = z
  .object({
    fullName: z.string().trim().min(2, "Patient full name must be at least 2 characters.").max(120),
    mobileNumber: z.string().trim().min(10, "Valid mobile number is required.").max(20),
    email: z.preprocess(
      (v) => (v === null || v === undefined ? "" : String(v).trim()),
      z.string().email("Please enter a valid email address.").or(z.literal(""))
    ),
    age: z
      .preprocess(
        (v) => (v === "" || v === undefined || v === null ? null : v),
        z.coerce.number().int().min(1).max(115).nullable()
      )
      .optional(),
    gender: z
      .preprocess(
        (v) => (v === "" || v === undefined || v === null ? null : v),
        z.enum(["Male", "Female", "Other", "Prefer not to say"]).nullable()
      )
      .optional(),
    guardianName: z.string().trim().max(120).optional().or(z.literal("")),
    guardianVerified: z.boolean().optional().default(false),
    confirmNow: z.boolean().default(true),
    assignedDentistId: z.string().trim().min(1).max(64),
    dateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."),
    timeStr: z.string().optional().default("10:00"),
    durationMinutes: z.coerce.number().int().min(10).max(180).default(30),
    estimatedWaitMinutes: z.coerce.number().int().min(0).max(240).default(10),
    markArrived: z.boolean().default(true),
    adminNotes: z.string().trim().max(500).optional().default(""),
    whatsappUpdatesConsent: z.boolean().optional().default(false),
    followUpConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (!normalizeIndianPhoneE164(data.mobileNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mobileNumber"],
        message: "Enter a valid 10-digit Indian mobile number (+91, starting 6–9).",
      });
    }
    if (data.age !== null && data.age !== undefined && data.age < 18) {
      if (!data.guardianName || data.guardianName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Guardian full name is required for patients under 18.",
        });
      }
    }
  });

export async function POST(request: NextRequest) {
  const session = await requireStaffSession(["owner", "administrator", "receptionist"]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = WalkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid walk-in booking details." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { staff, adminDb } = session;
  const todayIst = getTodayIstDateIso();
  const mobileE164 = normalizeIndianPhoneE164(input.mobileNumber)!;
  const normalizedEmail = input.email ? input.email.toLowerCase() : null;

  if (input.dateIso < todayIst) {
    return NextResponse.json(
      { error: "Walk-in appointment date cannot be in the past (IST)." },
      { status: 400 }
    );
  }

  // Verify selected dentist exists and is active
  const { data: dentistRow } = await adminDb
    .from("dentists")
    .select("id, full_name, specialisation, is_active")
    .eq("id", input.assignedDentistId)
    .maybeSingle();

  if (!dentistRow || !dentistRow.is_active) {
    return NextResponse.json(
      { error: "Selected dentist is inactive or not found." },
      { status: 400 }
    );
  }

  let timeHHMMSS: string | null = null;
  if (input.confirmNow) {
    timeHHMMSS = normalizeTimeToHHMMSS(input.timeStr || "");
    if (!timeHHMMSS) {
      return NextResponse.json(
        { error: "Select a valid time slot (IST)." },
        { status: 400 }
      );
    }

    const avail = await verifyServerSlotAvailability({
      adminDb,
      assignedDentistId: input.assignedDentistId,
      confirmedDate: input.dateIso,
      timeHHMMSS,
      durationMinutes: input.durationMinutes,
    });
    if (!avail.ok) {
      return NextResponse.json({ error: avail.error }, { status: 409 });
    }
  } else {
    // Even for pending walk-in requests, block Sundays/dentist off-days & holidays
    const dow = getIstDayOfWeek(input.dateIso);
    const [{ data: sched }, { data: holidays }] = await Promise.all([
      adminDb
        .from("dentist_schedules")
        .select("is_working_day")
        .eq("dentist_id", dentistRow.id)
        .eq("day_of_week", dow)
        .maybeSingle(),
      adminDb
        .from("dentist_schedule_exceptions")
        .select("dentist_id, reason")
        .eq("exception_date", input.dateIso)
        .eq("exception_type", "holiday"),
    ]);

    if (sched && !sched.is_working_day) {
      return NextResponse.json(
        { error: `${dentistRow.full_name} is off on that weekday.` },
        { status: 409 }
      );
    }
    if (!sched && dow === 0) {
      return NextResponse.json(
        { error: "Clinic is closed on Sundays (IST)." },
        { status: 409 }
      );
    }
    const holidayMatch = (holidays ?? []).find(
      (h) => h.dentist_id === null || h.dentist_id === dentistRow.id
    );
    if (holidayMatch) {
      return NextResponse.json(
        {
          error: holidayMatch.reason
            ? `Selected date is a holiday (${holidayMatch.reason}).`
            : "Selected date is marked as a holiday.",
        },
        { status: 409 }
      );
    }
  }

  // Upsert/match patient safely by phone + lowercase name
  const { data: existingPatients } = await adminDb
    .from("patients")
    .select("id, full_name, age, gender, email, guardian_name, guardian_verified")
    .eq("mobile_e164", mobileE164);

  const matchedPatient = (existingPatients ?? []).find(
    (p) => p.full_name.trim().toLowerCase() === input.fullName.toLowerCase()
  );

  let patientId: string;
  const submittedAge = input.age ?? null;
  const submittedGender = input.gender ?? null;

  if (matchedPatient) {
    const patch: Record<string, unknown> = {
      email: normalizedEmail ?? matchedPatient.email ?? null,
    };
    if (submittedAge !== null) {
      patch.age = submittedAge;
      patch.guardian_name = submittedAge < 18 ? input.guardianName || matchedPatient.guardian_name || null : null;
      patch.guardian_verified = submittedAge < 18 ? Boolean(input.guardianVerified) : false;
    }
    if (submittedGender !== null) {
      patch.gender = submittedGender;
    }
    const { data: updP, error: updErr } = await adminDb
      .from("patients")
      .update(patch)
      .eq("id", matchedPatient.id)
      .select("id")
      .single();

    if (updErr || !updP) {
      return NextResponse.json(
        { error: updErr?.message || "Failed to update patient profile." },
        { status: 500 }
      );
    }
    patientId = updP.id;
  } else {
    const isMinor = submittedAge !== null && submittedAge < 18;
    const { data: insP, error: insErr } = await adminDb
      .from("patients")
      .insert({
        full_name: input.fullName,
        age: submittedAge,
        gender: submittedGender,
        mobile_e164: mobileE164,
        email: normalizedEmail,
        guardian_name: isMinor ? input.guardianName || null : null,
        guardian_verified: isMinor ? Boolean(input.guardianVerified) : false,
      })
      .select("id")
      .single();

    if (insErr || !insP) {
      return NextResponse.json(
        { error: insErr?.message || "Failed to save patient profile." },
        { status: 500 }
      );
    }
    patientId = insP.id;
  }

  // Insert appointment (with daily token retry loop if confirmNow is true)
  const { tokenHash: trackingTokenHash } = generateStatusTrackingToken();
  let bookingRef = generateBookingRef();
  let tokenNumber = input.confirmNow ? await getNextDailyClinicToken(adminDb, input.dateIso) : null;
  let createdAppt: Record<string, unknown> | null = null;
  let lastErr: { code?: string; message: string } | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const queueStatus = input.confirmNow
      ? input.dateIso === todayIst && input.markArrived
        ? "ARRIVED"
        : "WAITING"
      : "NOT_CHECKED_IN";

    const payload: Record<string, unknown> = {
      booking_ref: bookingRef,
      patient_id: patientId,
      preferred_dentist_id: dentistRow.id,
      preferred_dentist_label: dentistRow.full_name,
      assigned_dentist_id: input.confirmNow ? dentistRow.id : null,
      requested_date: input.dateIso,
      confirmed_date: input.confirmNow ? input.dateIso : null,
      confirmed_time_ist: input.confirmNow ? timeHHMMSS : null,
      duration_minutes: input.durationMinutes,
      token_number: tokenNumber,
      estimated_wait_minutes: input.confirmNow ? input.estimatedWaitMinutes : null,
      status: input.confirmNow ? "CONFIRMED" : "PENDING",
      queue_status: queueStatus,
      requires_reception_verification:
        submittedAge !== null && submittedAge < 18 && !input.guardianVerified,
      admin_notes: input.adminNotes || "Walk-in appointment logged at reception",
      approved_by: input.confirmNow ? staff.id : null,
      approved_at: input.confirmNow ? new Date().toISOString() : null,
      status_tracking_token_hash: trackingTokenHash,
    };

    const res = await adminDb.from("appointments").insert(payload).select("*").single();
    if (!res.error && res.data) {
      createdAppt = res.data as Record<string, unknown>;
      lastErr = null;
      break;
    }

    lastErr = res.error;
    if (res.error?.code === "23505" && /booking_ref/i.test(res.error.message || "")) {
      bookingRef = generateBookingRef();
      continue;
    }
    if (
      input.confirmNow &&
      res.error?.code === "23505" &&
      /token_number|unique_token_per_day/i.test(res.error.message || "")
    ) {
      tokenNumber = await getNextDailyClinicToken(adminDb, input.dateIso);
      continue;
    }
    break;
  }

  if (lastErr || !createdAppt) {
    const isConflict =
      lastErr?.code === "23505" ||
      /conflict|overlap|holiday|blocked|working/i.test(lastErr?.message || "");
    return NextResponse.json(
      { error: lastErr?.message || "Failed to create walk-in appointment." },
      { status: isConflict ? 409 : 500 }
    );
  }

  const apptId = String(createdAppt.id);

  await adminDb.from("communication_consent_records").insert({
    patient_id: patientId,
    appointment_id: apptId,
    whatsapp_updates_consent: Boolean(input.whatsappUpdatesConsent),
    post_visit_followup_consent: Boolean(input.followUpConsent),
    consent_source: "reception_walk_in",
  });

  await adminDb.from("appointment_status_history").insert({
    appointment_id: apptId,
    previous_status: null,
    new_status: input.confirmNow ? "CONFIRMED" : "PENDING",
    previous_queue_status: null,
    new_queue_status: String(createdAppt.queue_status),
    changed_by: staff.id,
    note: input.confirmNow
      ? `Walk-in confirmed by ${staff.fullName}: ${dentistRow.full_name}, ${input.dateIso} ${formatTime24To12Ist(timeHHMMSS)} IST, Token #${tokenNumber}.`
      : `Walk-in request logged by ${staff.fullName} for ${input.dateIso}.`,
  });

  let confirmationDocument: Record<string, unknown> | null = null;
  if (input.confirmNow && timeHHMMSS && tokenNumber) {
    const issued = await issueVersionedConfirmationDocument({
      adminDb,
      appointmentId: apptId,
      bookingRef,
      patientName: input.fullName,
      assignedDentistId: dentistRow.id,
      confirmedDate: input.dateIso,
      confirmedTimeIst: timeHHMMSS,
      tokenNumber,
      staffId: staff.id,
    });
    confirmationDocument = {
      documentNumber: issued.document.document_number,
      version: issued.document.version,
      verificationCode: issued.tokenRow.verification_code,
      verificationUrl: `/verify-appointment/${issued.rawToken}`,
    };

    const { data: clinicFeeRow } = await adminDb
      .from("clinic_configuration")
      .select("configured_consultation_fee")
      .eq("id", "default")
      .maybeSingle();

    const configuredFee =
      clinicFeeRow?.configured_consultation_fee !== null &&
      clinicFeeRow?.configured_consultation_fee !== undefined
        ? Number(clinicFeeRow.configured_consultation_fee)
        : 0;

    const { data: createdPay } = await adminDb
      .from("payment_records")
      .insert({
        appointment_id: apptId,
        patient_id: patientId,
        total_amount: configuredFee,
        amount_paid: 0,
        payment_status: "UNPAID",
        notes:
          configuredFee > 0
            ? "Walk-in consultation fee (Pay at Clinic)"
            : "Pay at Clinic — fee to be recorded at reception",
        recorded_by: staff.id,
      })
      .select("id, total_amount")
      .maybeSingle();

    if (createdPay) {
      await adminDb.from("payment_history_logs").insert({
        payment_id: createdPay.id,
        appointment_id: apptId,
        action_type: "CREATED",
        new_total_amount: createdPay.total_amount,
        new_amount_paid: 0,
        new_status: "UNPAID",
        reason: "Walk-in Pay-at-Clinic tracker created at reception",
        recorded_by: staff.id,
      });
    }

    const originUrl =
      request.nextUrl.origin ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "https://smilecraft.dental";

    await orchestrateConfirmedAppointmentWhatsApp({
      adminDb,
      originUrl,
      appointmentId: apptId,
      bookingRef,
      actionType: "approve",
      patientId,
      patientName: input.fullName,
      patientPhoneE164: mobileE164,
      dentistName: dentistRow.full_name,
      dentistSpecialisation: dentistRow.specialisation || "Dental Care",
      preferredDentistLabel: dentistRow.full_name,
      confirmedDate: input.dateIso,
      confirmedTimeIst: timeHHMMSS,
      tokenNumber,
      estimatedWaitMinutes: input.estimatedWaitMinutes,
      documentId: issued.document.id,
      documentNumber: issued.document.document_number,
      documentVersion: issued.document.version,
      verificationCode: issued.tokenRow.verification_code,
      rawToken: issued.rawToken,
      hasUpdatesConsent: Boolean(input.whatsappUpdatesConsent),
    });
  }

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "APPOINTMENT_WALKIN_CREATED",
    entityType: "appointments",
    entityId: apptId,
    details: {
      bookingRef,
      confirmNow: input.confirmNow,
      assignedDentistId: dentistRow.id,
      dateIso: input.dateIso,
      timeHHMMSS,
      tokenNumber,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      appointment: createdAppt,
      confirmationDocument,
    },
    { status: 201 }
  );
}
