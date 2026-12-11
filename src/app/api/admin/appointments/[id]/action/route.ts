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
import {
  issueVersionedConfirmationDocument,
  revokeAppointmentDocumentsAndTokens,
} from "@/lib/documents/verificationService";
import { orchestrateConfirmedAppointmentWhatsApp } from "@/lib/whatsapp/automationService";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    assignedDentistId: z.string().min(1),
    confirmedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    confirmedTime: z.string().min(4),
    tokenNumber: z.coerce.number().int().positive().optional(),
    estimatedWaitMinutes: z.coerce.number().int().min(0).max(240).optional(),
    durationMinutes: z.coerce.number().int().min(10).max(180).default(30),
    adminNotes: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("reschedule"),
    assignedDentistId: z.string().min(1),
    confirmedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    confirmedTime: z.string().min(4),
    tokenNumber: z.coerce.number().int().positive().optional(),
    estimatedWaitMinutes: z.coerce.number().int().min(0).max(240).optional(),
    durationMinutes: z.coerce.number().int().min(10).max(180).default(30),
    adminNotes: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("clarify"),
    note: z.string().trim().min(3).max(500),
  }),
  z.object({
    action: z.literal("reject"),
    reason: z.string().trim().min(3).max(500),
  }),
  z.object({
    action: z.literal("cancel"),
    reason: z.string().trim().min(3).max(500),
  }),
  z.object({
    action: z.literal("complete"),
  }),
  z.object({
    action: z.literal("no_show"),
  }),
  z.object({
    action: z.literal("queue_update"),
    queueStatus: z.enum([
      "NOT_CHECKED_IN",
      "WAITING",
      "ARRIVED",
      "IN_CONSULTATION",
      "COMPLETED",
      "SKIPPED",
    ]),
    estimatedWaitMinutes: z.coerce.number().int().min(0).max(240).optional(),
  }),
]);

function maskPhone(phone: string): string {
  if (phone.length <= 6) return "******";
  return `${phone.slice(0, 6)}XXXX${phone.slice(-2)}`;
}

async function checkSlotAvailability(params: {
  adminDb: SupabaseClient;
  appointmentId: string;
  assignedDentistId: string;
  confirmedDate: string;
  timeHHMMSS: string;
  durationMinutes: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { adminDb, appointmentId, assignedDentistId, confirmedDate, timeHHMMSS, durationMinutes } = params;
  const todayIst = getTodayIstDateIso();
  if (confirmedDate < todayIst) {
    return { ok: false, error: "Confirmed date cannot be in the past (IST)." };
  }

  const dow = getIstDayOfWeek(confirmedDate);
  const { data: sched } = await adminDb
    .from("dentist_schedules")
    .select("*")
    .eq("dentist_id", assignedDentistId)
    .eq("day_of_week", dow)
    .maybeSingle();

  if (sched) {
    if (!sched.is_working_day) {
      return { ok: false, error: "Assigned dentist is not scheduled to work on that weekday." };
    }
    const startMins = Number(timeHHMMSS.slice(0, 2)) * 60 + Number(timeHHMMSS.slice(3, 5));
    const endMins = startMins + durationMinutes;
    const wStart = Number(sched.start_time_ist.slice(0, 2)) * 60 + Number(sched.start_time_ist.slice(3, 5));
    const wEnd = Number(sched.end_time_ist.slice(0, 2)) * 60 + Number(sched.end_time_ist.slice(3, 5));
    if (startMins < wStart || endMins > wEnd) {
      return {
        ok: false,
        error: `Requested time (${formatTime24To12Ist(timeHHMMSS)}) falls outside dentist working hours (${sched.start_time_ist.slice(0, 5)}–${sched.end_time_ist.slice(0, 5)}).`,
      };
    }
  } else if (dow === 0) {
    return { ok: false, error: "Clinic is closed on Sundays." };
  }

  const { data: exceptions } = await adminDb
    .from("dentist_schedule_exceptions")
    .select("*")
    .eq("exception_date", confirmedDate);

  const reqStartMins = Number(timeHHMMSS.slice(0, 2)) * 60 + Number(timeHHMMSS.slice(3, 5));
  const reqEndMins = reqStartMins + durationMinutes;

  for (const ex of exceptions ?? []) {
    if (ex.dentist_id !== null && ex.dentist_id !== assignedDentistId) continue;
    if (ex.exception_type === "holiday") {
      return { ok: false, error: `Selected date is marked as a holiday${ex.reason ? ` (${ex.reason})` : ""}.` };
    }
    if (ex.exception_type === "blocked_slot" && ex.start_time_ist && ex.end_time_ist) {
      const bStart = Number(ex.start_time_ist.slice(0, 2)) * 60 + Number(ex.start_time_ist.slice(3, 5));
      const bEnd = Number(ex.end_time_ist.slice(0, 2)) * 60 + Number(ex.end_time_ist.slice(3, 5));
      if (reqStartMins < bEnd && reqEndMins > bStart) {
        return { ok: false, error: `Selected time overlaps a blocked slot (${ex.start_time_ist.slice(0, 5)}–${ex.end_time_ist.slice(0, 5)}).` };
      }
    }
  }

  const { data: existingConfirmed } = await adminDb
    .from("appointments")
    .select("id, booking_ref, confirmed_time_ist, duration_minutes")
    .eq("assigned_dentist_id", assignedDentistId)
    .eq("confirmed_date", confirmedDate)
    .eq("status", "CONFIRMED")
    .neq("id", appointmentId);

  for (const row of existingConfirmed ?? []) {
    if (!row.confirmed_time_ist) continue;
    const eStart = Number(row.confirmed_time_ist.slice(0, 2)) * 60 + Number(row.confirmed_time_ist.slice(3, 5));
    const eEnd = eStart + (row.duration_minutes || 30);
    if (reqStartMins < eEnd && reqEndMins > eStart) {
      return {
        ok: false,
        error: `Conflict detected: overlaps existing booking ${row.booking_ref} at ${formatTime24To12Ist(row.confirmed_time_ist)}.`,
      };
    }
  }

  return { ok: true };
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffSession();
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { id } = await context.params;
  const { staff, adminDb } = session;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid action input." },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const { data: appt, error: apptErr } = await adminDb
    .from("appointments")
    .select("*, patient:patients(*)")
    .eq("id", id)
    .maybeSingle();

  if (apptErr || !appt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  // Enforce strict role boundaries
  if (staff.role === "dentist") {
    const allowedDentistActions = ["queue_update", "complete", "no_show"];
    if (!allowedDentistActions.includes(input.action) || appt.assigned_dentist_id !== staff.linkedDentistId) {
      return NextResponse.json(
        { error: "Dentists can only update queue/completion status for their own assigned appointments." },
        { status: 403 }
      );
    }
  }

  // Latest consent check for WhatsApp job queueing
  const { data: consentRow } = await adminDb
    .from("communication_consent_records")
    .select("*")
    .eq("patient_id", appt.patient_id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const hasUpdatesConsent = Boolean(consentRow?.whatsapp_updates_consent);
  const maskedPhone = maskPhone(appt.patient?.mobile_e164 || "+910000000000");

  if (input.action === "approve" || input.action === "reschedule") {
    const timeHHMMSS = normalizeTimeToHHMMSS(input.confirmedTime);
    if (!timeHHMMSS) {
      return NextResponse.json(
        { error: "Confirmed time must be a valid IST time (HH:MM)." },
        { status: 400 }
      );
    }

    const { data: dentistRow } = await adminDb
      .from("dentists")
      .select("id, full_name, specialisation, is_active")
      .eq("id", input.assignedDentistId)
      .maybeSingle();

    if (!dentistRow || !dentistRow.is_active) {
      return NextResponse.json(
        { error: "Assigned dentist not found or inactive." },
        { status: 400 }
      );
    }

    const availability = await checkSlotAvailability({
      adminDb,
      appointmentId: id,
      assignedDentistId: input.assignedDentistId,
      confirmedDate: input.confirmedDate,
      timeHHMMSS,
      durationMinutes: input.durationMinutes,
    });

    if (!availability.ok) {
      return NextResponse.json({ error: availability.error }, { status: 409 });
    }

function isTokenUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code !== "23505") return false;
  const msg = (error.message || "").toLowerCase();
  return (
    msg.includes("unique_token_per_day") ||
    msg.includes("token_number") ||
    msg.includes("confirmed_date")
  );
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

    // Concurrency-safe, idempotent daily clinic-wide sequential token allocation
    const hasExplicitToken =
      typeof input.tokenNumber === "number" && Number.isFinite(input.tokenNumber);
    let tokenNumber: number;
    if (hasExplicitToken) {
      tokenNumber = input.tokenNumber!;
    } else if (
      appt.status === "CONFIRMED" &&
      appt.confirmed_date === input.confirmedDate &&
      typeof appt.token_number === "number" &&
      appt.token_number > 0
    ) {
      // Preserve existing token idempotently when rescheduling time/dentist on the same confirmed date
      tokenNumber = appt.token_number;
    } else {
      tokenNumber = await getNextDailyClinicToken(adminDb, input.confirmedDate);
    }

    let updatedAppt: Record<string, unknown> | null = null;
    let updErr: { code?: string; message: string } | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const attemptRes = await adminDb
        .from("appointments")
        .update({
          assigned_dentist_id: input.assignedDentistId,
          confirmed_date: input.confirmedDate,
          confirmed_time_ist: timeHHMMSS,
          duration_minutes: input.durationMinutes,
          token_number: tokenNumber,
          estimated_wait_minutes: input.estimatedWaitMinutes ?? 10,
          status: "CONFIRMED",
          queue_status:
            appt.queue_status === "NOT_CHECKED_IN" ? "WAITING" : appt.queue_status,
          admin_notes: input.adminNotes ?? appt.admin_notes,
          approved_by: staff.id,
          approved_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .single();

      if (!attemptRes.error && attemptRes.data) {
        updatedAppt = attemptRes.data as Record<string, unknown>;
        updErr = null;
        break;
      }

      updErr = attemptRes.error;
      if (!hasExplicitToken && isTokenUniqueViolation(updErr)) {
        // Another staff approval claimed this token concurrently — advance cleanly and retry
        tokenNumber = await getNextDailyClinicToken(adminDb, input.confirmedDate);
        continue;
      }
      break;
    }

    if (updErr || !updatedAppt) {
      const msg = updErr?.message || "Failed to confirm appointment slot.";
      const isConflict =
        updErr?.code === "23505" ||
        /conflict|overlap|holiday|blocked|working/i.test(msg);
      return NextResponse.json(
        {
          error: isTokenUniqueViolation(updErr)
            ? `Token #${tokenNumber} is already assigned on ${input.confirmedDate}. Leave Token # blank for automatic sequential assignment or choose another token.`
            : msg,
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    // Issue versioned Confirmation Document & unpredictable QR Verification Token
    // (Automatically revokes any previous QR tokens & supersedes older documents on reschedule)
    const issued = await issueVersionedConfirmationDocument({
      adminDb,
      appointmentId: id,
      bookingRef: appt.booking_ref,
      patientName: appt.patient?.full_name || "Patient",
      assignedDentistId: input.assignedDentistId,
      confirmedDate: input.confirmedDate,
      confirmedTimeIst: timeHHMMSS,
      tokenNumber,
      staffId: staff.id,
      supersedeReason:
        input.action === "reschedule"
          ? `Rescheduled to ${input.confirmedDate} at ${formatTime24To12Ist(timeHHMMSS)} IST`
          : undefined,
    });

    // Ensure initial Pay-at-Clinic tracking row exists without inventing consultation charges
    const [{ data: existingPay }, { data: clinicFeeRow }] = await Promise.all([
      adminDb
        .from("payment_records")
        .select("id")
        .eq("appointment_id", id)
        .limit(1),
      adminDb
        .from("clinic_configuration")
        .select("configured_consultation_fee")
        .eq("id", "default")
        .maybeSingle(),
    ]);

    if (!existingPay || existingPay.length === 0) {
      const configuredFee =
        clinicFeeRow?.configured_consultation_fee !== null &&
        clinicFeeRow?.configured_consultation_fee !== undefined
          ? Number(clinicFeeRow.configured_consultation_fee)
          : 0;

      const { data: createdPay } = await adminDb
        .from("payment_records")
        .insert({
          appointment_id: id,
          patient_id: appt.patient_id,
          total_amount: configuredFee,
          amount_paid: 0,
          payment_status: "UNPAID",
          notes:
            configuredFee > 0
              ? "Clinic-configured consultation fee"
              : "Pay at Clinic — fee to be recorded at reception",
          recorded_by: staff.id,
        })
        .select("id, total_amount, amount_paid, payment_status")
        .maybeSingle();

      if (createdPay) {
        await adminDb.from("payment_history_logs").insert({
          payment_id: createdPay.id,
          appointment_id: id,
          action_type: "CREATED",
          new_total_amount: createdPay.total_amount,
          new_amount_paid: 0,
          new_status: "UNPAID",
          reason:
            configuredFee > 0
              ? "Auto-created from clinic-configured consultation fee on approval"
              : "Auto-created unpaid tracker on approval (no fee invented)",
          recorded_by: staff.id,
        });
      }
    }

    const originUrl =
      request.nextUrl.origin ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "https://smilecraft.dental";

    const friendlyTime = formatTime24To12Ist(timeHHMMSS);
    const waResult = await orchestrateConfirmedAppointmentWhatsApp({
      adminDb,
      originUrl,
      appointmentId: id,
      bookingRef: appt.booking_ref,
      actionType: input.action,
      patientId: appt.patient_id,
      patientName: appt.patient?.full_name || "Patient",
      patientPhoneE164: appt.patient?.mobile_e164 || "",
      dentistName: dentistRow.full_name,
      dentistSpecialisation: dentistRow.specialisation || "Dental Care",
      preferredDentistLabel: appt.preferred_dentist_label || "Any Available Dentist",
      confirmedDate: input.confirmedDate,
      confirmedTimeIst: timeHHMMSS,
      tokenNumber,
      estimatedWaitMinutes: input.estimatedWaitMinutes ?? 10,
      documentId: issued.document.id,
      documentNumber: issued.document.document_number,
      documentVersion: issued.document.version,
      verificationCode: issued.tokenRow.verification_code,
      rawToken: issued.rawToken,
      hasUpdatesConsent,
    });

    await adminDb.from("appointment_status_history").insert({
      appointment_id: id,
      previous_status: appt.status,
      new_status: "CONFIRMED",
      previous_queue_status: appt.queue_status,
      new_queue_status: updatedAppt.queue_status,
      changed_by: staff.id,
      note: `${input.action === "approve" ? "Approved" : "Rescheduled"}: ${dentistRow.full_name}, ${input.confirmedDate} ${friendlyTime} IST, Token #${tokenNumber}.`,
    });

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action:
        input.action === "approve" ? "APPOINTMENT_APPROVED" : "APPOINTMENT_RESCHEDULED",
      entityType: "appointments",
      entityId: id,
      details: {
        bookingRef: appt.booking_ref,
        assignedDentistId: input.assignedDentistId,
        confirmedDate: input.confirmedDate,
        confirmedTime: timeHHMMSS,
        tokenNumber,
        documentNumber: issued.document.document_number,
        verificationCode: issued.tokenRow.verification_code,
        whatsappConfirmationStatus: waResult.confirmationStatus,
        reminderScheduled: waResult.reminderScheduled,
      },
    });

    return NextResponse.json({
      ok: true,
      appointment: updatedAppt,
      confirmationDocument: {
        documentNumber: issued.document.document_number,
        version: issued.document.version,
        verificationCode: issued.tokenRow.verification_code,
        verificationUrl: `/verify-appointment/${issued.rawToken}`,
      },
      whatsapp: waResult,
    });
  }

  if (input.action === "clarify" || input.action === "reject" || input.action === "cancel") {
    const statusMap = {
      clarify: "CLARIFICATION_REQUESTED",
      reject: "REJECTED",
      cancel: "CANCELLED",
    } as const;
    const nextStatus = statusMap[input.action];
    const detailText = input.action === "clarify" ? input.note : input.reason;

    const patch: Record<string, unknown> = {
      status: nextStatus,
    };
    if (input.action === "clarify") patch.clarification_note = detailText;
    if (input.action === "reject") patch.rejection_reason = detailText;
    if (input.action === "cancel") {
      patch.cancellation_reason = detailText;
      patch.queue_status = "SKIPPED";
    }

    const { data: updatedAppt, error: updErr } = await adminDb
      .from("appointments")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Cancel active scheduled jobs & follow-ups
    await adminDb
      .from("notification_jobs")
      .update({ status: "CANCELLED" })
      .eq("appointment_id", id)
      .in("status", ["QUEUED", "DUE"]);

    if (input.action === "cancel" || input.action === "reject") {
      await Promise.all([
        adminDb
          .from("follow_up_schedules")
          .update({ status: "CANCELLED" })
          .eq("appointment_id", id)
          .eq("status", "SCHEDULED"),
        revokeAppointmentDocumentsAndTokens({
          adminDb,
          appointmentId: id,
          reason: `Appointment ${nextStatus}: ${detailText}`,
        }),
      ]);
    }

    if (hasUpdatesConsent) {
      const noticeType =
        input.action === "clarify" ? "CLARIFICATION_REQUEST" : "CANCELLATION_NOTICE";
      const summary = `${appt.booking_ref}: Status updated to ${nextStatus}. Note: ${detailText}`;
      const { data: jobRow } = await adminDb
        .from("notification_jobs")
        .insert({
          appointment_id: id,
          patient_id: appt.patient_id,
          job_type: noticeType,
          scheduled_for: new Date().toISOString(),
          status: "SIMULATED",
          payload_preview: summary,
        })
        .select("id")
        .single();

      await adminDb.from("notification_delivery_logs").insert({
        notification_job_id: jobRow?.id ?? null,
        appointment_id: id,
        recipient_masked: maskedPhone,
        delivery_status: "SIMULATED_LOGGED",
        payload_summary: summary,
      });
    }

    await adminDb.from("appointment_status_history").insert({
      appointment_id: id,
      previous_status: appt.status,
      new_status: nextStatus,
      previous_queue_status: appt.queue_status,
      new_queue_status: updatedAppt.queue_status,
      changed_by: staff.id,
      note: detailText,
    });

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: `APPOINTMENT_${nextStatus}`,
      entityType: "appointments",
      entityId: id,
      details: { bookingRef: appt.booking_ref, note: detailText },
    });

    return NextResponse.json({ ok: true, appointment: updatedAppt });
  }

  if (input.action === "complete" || input.action === "no_show") {
    const nextStatus = input.action === "complete" ? "COMPLETED" : "NO_SHOW";
    const nextQueue = input.action === "complete" ? "COMPLETED" : "SKIPPED";

    const { data: updatedAppt, error: updErr } = await adminDb
      .from("appointments")
      .update({ status: nextStatus, queue_status: nextQueue })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    await adminDb.from("appointment_status_history").insert({
      appointment_id: id,
      previous_status: appt.status,
      new_status: nextStatus,
      previous_queue_status: appt.queue_status,
      new_queue_status: nextQueue,
      changed_by: staff.id,
      note: `Marked ${nextStatus} by ${staff.fullName}.`,
    });

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: `APPOINTMENT_${nextStatus}`,
      entityType: "appointments",
      entityId: id,
      details: { bookingRef: appt.booking_ref },
    });

    return NextResponse.json({ ok: true, appointment: updatedAppt });
  }

  // Queue state transition
  const patch: Record<string, unknown> = { queue_status: input.queueStatus };
  if (input.estimatedWaitMinutes !== undefined) {
    patch.estimated_wait_minutes = input.estimatedWaitMinutes;
  }
  if (input.queueStatus === "COMPLETED" && appt.status === "CONFIRMED") {
    patch.status = "COMPLETED";
  }

  const { data: updatedAppt, error: qErr } = await adminDb
    .from("appointments")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (qErr) {
    return NextResponse.json({ error: qErr.message }, { status: 500 });
  }

  await adminDb.from("appointment_status_history").insert({
    appointment_id: id,
    previous_status: appt.status,
    new_status: updatedAppt.status,
    previous_queue_status: appt.queue_status,
    new_queue_status: input.queueStatus,
    changed_by: staff.id,
    note: `Queue updated to ${input.queueStatus}.`,
  });

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "QUEUE_STATUS_UPDATED",
    entityType: "appointments",
    entityId: id,
    details: { bookingRef: appt.booking_ref, queueStatus: input.queueStatus },
  });

  return NextResponse.json({ ok: true, appointment: updatedAppt });
}
