import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getMissingSupabaseEnvVars, hasServiceRoleConfig } from "@/lib/supabase/config";
import { getIstDayOfWeek, getTodayIstDateIso } from "@/lib/timezone/ist";
import { checkRateLimit, rateLimitedResponse } from "@/lib/security/rateLimit";
import { generateStatusTrackingToken } from "@/lib/security/trackingToken";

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

function logBookingDbError(
  step: string,
  err: { code?: string; message?: string; details?: string; hint?: string } | null
) {
  if (!err) return;
  console.error(`[appointments/request] ${step} failed:`, {
    code: err.code ?? null,
    message: err.message ?? null,
    details: err.details ?? null,
    hint: err.hint ?? null,
  });
}

function isMissingTrackingHashColumn(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code ?? "";
  const msg = err.message ?? "";
  return (
    (code === "PGRST204" || code === "42703") &&
    /status_tracking_token_hash/i.test(msg)
  );
}

const BookingRequestSchema = z
  .object({
    preferredDentistId: z.string().trim().min(1).max(64).default("any"),
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
    age: z
      .preprocess(
        (v) => (v === "" || v === undefined || v === null ? null : v),
        z.coerce.number().int().min(1, "Age must be between 1 and 115.").max(115).nullable()
      )
      .optional(),
    gender: z
      .preprocess(
        (v) => (v === "" || v === undefined || v === null ? null : v),
        z.enum(["Male", "Female", "Other", "Prefer not to say"]).nullable()
      )
      .optional(),
    mobileNumber: z.string().trim().min(10).max(20),
    requestedDateIso: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Requested date must be YYYY-MM-DD."),
    email: z.preprocess(
      (v) => (v === null || v === undefined ? "" : String(v).trim()),
      z.string().email("Please provide a valid email address.").or(z.literal(""))
    ),
    guardianName: z.string().trim().max(120).optional().or(z.literal("")),
    minorGuardianConfirmed: z.boolean().optional().default(false),
    preferredTreatmentId: z.string().trim().max(80).optional().or(z.literal("")),
    preferredTreatmentName: z.string().trim().max(120).optional().or(z.literal("")),
    requestedTimeSlot: z.string().trim().max(40).optional().or(z.literal("")),
    appointmentUpdatesConsent: z.boolean().optional().default(false),
    followUpConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (!normalizeIndianPhoneE164(data.mobileNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mobileNumber"],
        message: "Please enter a valid 10-digit Indian mobile number (+91, starting 6–9).",
      });
    }
    if (data.age !== null && data.age !== undefined && data.age < 18) {
      if (!data.guardianName || data.guardianName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Parent or guardian full name is required for patients below 18.",
        });
      }
      if (!data.minorGuardianConfirmed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["minorGuardianConfirmed"],
          message: "Guardian/receptionist verification acknowledgement is required for minors.",
        });
      }
    }
  });

function generateBookingRef(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  return `SC-${year}-${suffix}`;
}

export async function POST(request: NextRequest) {
  const rateCheck = checkRateLimit(request, "public-booking-request", 10, 60_000);
  if (!rateCheck.allowed) {
    return rateLimitedResponse(rateCheck.retryAfterSeconds);
  }

  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      {
        configured: false,
        missingEnv: getMissingSupabaseEnvVars(),
        error:
          "Clinic booking database is not connected yet. Configure Supabase environment variables in .env.local and apply migrations in supabase/migrations/.",
      },
      { status: 503 }
    );
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json(
      { error: "Database connection unavailable." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = BookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Invalid appointment request input.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const normalizedEmail = data.email ? data.email.toLowerCase() : null;
  const submittedAge = data.age ?? null;
  const submittedGender = data.gender ?? null;
  const mobileE164 = normalizeIndianPhoneE164(data.mobileNumber)!;
  const todayIst = getTodayIstDateIso();

  if (data.requestedDateIso < todayIst) {
    return NextResponse.json(
      { error: "Past dates cannot be requested." },
      { status: 400 }
    );
  }

  const dow = getIstDayOfWeek(data.requestedDateIso);
  if (dow === 0) {
    return NextResponse.json(
      { error: "Clinic is closed on Sundays (IST). Please choose Monday–Saturday." },
      { status: 400 }
    );
  }

  // Validate preferred dentist & schedule availability server-side
  let preferredDentistId: string | null = null;
  let preferredDentistLabel = "Any Available Dentist";

  if (data.preferredDentistId && data.preferredDentistId !== "any") {
    const { data: dentistRow, error: dentistErr } = await adminDb
      .from("dentists")
      .select("id, full_name, is_active, accepting_requests")
      .eq("id", data.preferredDentistId)
      .maybeSingle();

    if (dentistErr) {
      return NextResponse.json({ error: dentistErr.message }, { status: 500 });
    }
    if (!dentistRow || !dentistRow.is_active || !dentistRow.accepting_requests) {
      return NextResponse.json(
        { error: "Selected preferred dentist is currently unavailable." },
        { status: 400 }
      );
    }
    preferredDentistId = dentistRow.id;
    preferredDentistLabel = dentistRow.full_name;

    // Check dentist weekly schedule
    const { data: schedRow } = await adminDb
      .from("dentist_schedules")
      .select("is_working_day")
      .eq("dentist_id", dentistRow.id)
      .eq("day_of_week", dow)
      .maybeSingle();

    if (schedRow && !schedRow.is_working_day) {
      return NextResponse.json(
        {
          error: `${dentistRow.full_name} does not consult on the selected weekday.`,
        },
        { status: 400 }
      );
    }
  }

  // Check holidays (clinic-wide or specific dentist)
  const holidayQuery = adminDb
    .from("dentist_schedule_exceptions")
    .select("id, reason, dentist_id")
    .eq("exception_date", data.requestedDateIso)
    .eq("exception_type", "holiday");

  const { data: holidays } = await holidayQuery;
  const blockingHoliday = (holidays ?? []).find(
    (h) => h.dentist_id === null || h.dentist_id === preferredDentistId
  );

  if (blockingHoliday) {
    return NextResponse.json(
      {
        error: blockingHoliday.reason
          ? `Selected date is unavailable (${blockingHoliday.reason}).`
          : "Selected date is marked as a clinic holiday.",
      },
      { status: 400 }
    );
  }

  // Upsert / match patient safely (composite identity: phone + lower(full_name))
  const { data: existingPatients } = await adminDb
    .from("patients")
    .select("id, full_name, age, gender, is_minor, email, guardian_name, guardian_verified")
    .eq("mobile_e164", mobileE164);

  const normalizedNameLower = data.fullName.toLowerCase();
  const matchedPatient = (existingPatients ?? []).find(
    (p) => p.full_name.trim().toLowerCase() === normalizedNameLower
  );

  let patientId: string;
  let requiresReceptionVerification = false;

  if (matchedPatient) {
    const resolvedAge =
      submittedAge !== null ? submittedAge : matchedPatient.age;
    const isMinorPatient = resolvedAge !== null && resolvedAge < 18;
    requiresReceptionVerification =
      isMinorPatient && !matchedPatient.guardian_verified;

    const updatePayload: Record<string, unknown> = {
      email: normalizedEmail ?? matchedPatient.email ?? null,
    };
    if (submittedAge !== null) {
      updatePayload.age = submittedAge;
      updatePayload.guardian_name =
        submittedAge < 18
          ? data.guardianName || matchedPatient.guardian_name || null
          : null;
      updatePayload.guardian_verified =
        submittedAge < 18 ? Boolean(data.minorGuardianConfirmed) : false;
    }
    if (submittedGender !== null) {
      updatePayload.gender = submittedGender;
    }

    const { data: updatedPatient, error: updErr } = await adminDb
      .from("patients")
      .update(updatePayload)
      .eq("id", matchedPatient.id)
      .select("id")
      .single();

    if (updErr || !updatedPatient) {
      logBookingDbError("patients.update", updErr);
      return NextResponse.json(
        {
          error: updErr?.message
            ? `Failed to update patient profile (${updErr.code || "DB_ERROR"}): ${updErr.message}`
            : "Failed to update patient profile.",
        },
        { status: 500 }
      );
    }
    patientId = updatedPatient.id;
  } else {
    const isMinorPatient = submittedAge !== null && submittedAge < 18;
    requiresReceptionVerification = isMinorPatient;

    const { data: insertedPatient, error: insPatientErr } = await adminDb
      .from("patients")
      .insert({
        full_name: data.fullName,
        age: submittedAge,
        gender: submittedGender,
        mobile_e164: mobileE164,
        email: normalizedEmail,
        guardian_name: isMinorPatient ? data.guardianName || null : null,
        guardian_verified: isMinorPatient ? Boolean(data.minorGuardianConfirmed) : false,
      })
      .select("id")
      .single();

    if (insPatientErr || !insertedPatient) {
      logBookingDbError("patients.insert", insPatientErr);
      return NextResponse.json(
        {
          error: insPatientErr?.message
            ? `Failed to save patient profile (${insPatientErr.code || "DB_ERROR"}): ${insPatientErr.message}`
            : "Failed to save patient profile.",
        },
        { status: 500 }
      );
    }
    patientId = insertedPatient.id;
  }

  // Prevent duplicate active bookings for the same patient on the same requested/confirmed date
  const { data: existingActiveBooking } = await adminDb
    .from("appointments")
    .select("booking_ref, status")
    .eq("patient_id", patientId)
    .in("status", ["PENDING", "CLARIFICATION_REQUESTED", "CONFIRMED"])
    .or(`requested_date.eq.${data.requestedDateIso},confirmed_date.eq.${data.requestedDateIso}`)
    .limit(1)
    .maybeSingle();

  if (existingActiveBooking) {
    return NextResponse.json(
      {
        error: `An active appointment (${existingActiveBooking.booking_ref} — ${existingActiveBooking.status}) already exists for this mobile number on ${data.requestedDateIso}. Please use Check Status / Slip or contact reception to modify it.`,
        duplicateBookingRef: existingActiveBooking.booking_ref,
      },
      { status: 409 }
    );
  }

  // Create PENDING appointment with preferred dentist stored separately from assigned_dentist_id
  let bookingRef = generateBookingRef();
  const consentRecordedAtIso = new Date().toISOString();
  const { rawToken: trackingToken, tokenHash: trackingTokenHash } =
    generateStatusTrackingToken();

  let appointmentId: string | null = null;
  let includeTrackingHash = true;
  let trackingSaved = false;
  let lastApptErr: { code?: string; message?: string; details?: string; hint?: string } | null = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const insertPayload: Record<string, unknown> = {
      booking_ref: bookingRef,
      patient_id: patientId,
      preferred_dentist_id: preferredDentistId,
      preferred_dentist_label: preferredDentistLabel,
      assigned_dentist_id: null,
      requested_date: data.requestedDateIso,
      status: "PENDING",
      queue_status: "NOT_CHECKED_IN",
      requires_reception_verification: requiresReceptionVerification,
    };

    if (includeTrackingHash) {
      insertPayload.status_tracking_token_hash = trackingTokenHash;
    }

    const { data: apptRow, error: apptErr } = await adminDb
      .from("appointments")
      .insert(insertPayload)
      .select("id, booking_ref")
      .single();

    if (!apptErr && apptRow) {
      appointmentId = apptRow.id;
      bookingRef = apptRow.booking_ref;
      trackingSaved = includeTrackingHash;
      break;
    }

    lastApptErr = apptErr;

    if (includeTrackingHash && isMissingTrackingHashColumn(apptErr)) {
      logBookingDbError("appointments.insert(missing_tracking_hash_column)", apptErr);
      includeTrackingHash = false;
      continue;
    }

    if (apptErr?.code === "23505" && /booking_ref/i.test(apptErr.message || "")) {
      bookingRef = generateBookingRef();
      continue;
    }

    logBookingDbError("appointments.insert", apptErr);
    break;
  }

  if (!appointmentId) {
    return NextResponse.json(
      {
        error: lastApptErr?.message
          ? `Unable to create appointment request (${lastApptErr.code || "DB_ERROR"}): ${lastApptErr.message}`
          : "Unable to create appointment request. Please try again.",
      },
      { status: 500 }
    );
  }

  // Record communication consent + initial status history
  const { error: consentErr } = await adminDb
    .from("communication_consent_records")
    .insert({
      patient_id: patientId,
      appointment_id: appointmentId,
      whatsapp_updates_consent: Boolean(data.appointmentUpdatesConsent),
      post_visit_followup_consent: Boolean(data.followUpConsent),
      consent_source: "web_booking_popup",
      recorded_at: consentRecordedAtIso,
    });
  if (consentErr) {
    logBookingDbError("communication_consent_records.insert", consentErr);
  }

  const noteDetails = [
    preferredDentistLabel,
    `requested ${data.requestedDateIso}`,
    data.requestedTimeSlot ? `slot ${data.requestedTimeSlot}` : null,
    data.preferredTreatmentName ? `focus: ${data.preferredTreatmentName}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const { error: historyErr } = await adminDb
    .from("appointment_status_history")
    .insert({
      appointment_id: appointmentId,
      previous_status: null,
      new_status: "PENDING",
      previous_queue_status: null,
      new_queue_status: "NOT_CHECKED_IN",
      note: `Submitted online (${noteDetails}).`,
    });
  if (historyErr) {
    logBookingDbError("appointment_status_history.insert", historyErr);
  }

  return NextResponse.json(
    {
      ok: true,
      reference: bookingRef,
      status: "PENDING",
      preferredDentistLabel,
      preferredTreatmentName: data.preferredTreatmentName || null,
      requestedDateIso: data.requestedDateIso,
      requestedTimeSlot: data.requestedTimeSlot || null,
      phone: mobileE164,
      consentRecordedAtIso,
      whatsappUpdatesConsent: Boolean(data.appointmentUpdatesConsent),
      followUpConsent: Boolean(data.followUpConsent),
      requiresReceptionVerification,
      trackingToken: trackingSaved ? trackingToken : null,
      trackingPath: trackingSaved
        ? `/check-appointment-status?token=${trackingToken}`
        : "/check-appointment-status",
    },
    { status: 201 }
  );
}
