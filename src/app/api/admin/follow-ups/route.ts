import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import { getTodayIstDateIso } from "@/lib/timezone/ist";
import { isWhatsAppCloudConfigured } from "@/lib/whatsapp/cloudApi";

const ScheduleFollowUpSchema = z.object({
  action: z.literal("schedule").default("schedule"),
  appointmentId: z.string().uuid(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduledTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).default("10:00:00"),
  templateName: z.string().trim().min(2).max(120).default("post_visit_followup_v1"),
  followUpReason: z.string().trim().min(2).max(300),
  messagePreview: z.string().trim().min(10).max(1000).optional(),
});

const UpdateFollowUpSchema = z.discriminatedUnion("action", [
  ScheduleFollowUpSchema,
  z.object({
    action: z.literal("reschedule"),
    followUpId: z.string().uuid(),
    scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    scheduledTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  }),
  z.object({
    action: z.literal("cancel"),
    followUpId: z.string().uuid(),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await requireStaffSession([
    "owner",
    "administrator",
    "receptionist",
    "dentist",
  ]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Backward-compatible default when action field is omitted
  const normalizedBody =
    typeof body === "object" && body !== null && !("action" in body)
      ? { ...(body as Record<string, unknown>), action: "schedule" }
      : body;

  const parsed = UpdateFollowUpSchema.safeParse(normalizedBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid follow-up input." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { staff, adminDb } = session;

  if (input.action === "cancel") {
    const { data: fRow } = await adminDb
      .from("follow_up_schedules")
      .select("id, notification_job_id, appointment_id, dentist_id")
      .eq("id", input.followUpId)
      .maybeSingle();

    if (!fRow) {
      return NextResponse.json({ error: "Follow-up record not found." }, { status: 404 });
    }

    if (staff.role === "dentist" && fRow.dentist_id !== staff.linkedDentistId) {
      return NextResponse.json(
        { error: "Dentists can only cancel follow-ups assigned to them." },
        { status: 403 }
      );
    }

    await adminDb
      .from("follow_up_schedules")
      .update({ status: "CANCELLED" })
      .eq("id", input.followUpId);

    if (fRow.notification_job_id) {
      await adminDb
        .from("notification_jobs")
        .update({ status: "CANCELLED" })
        .eq("id", fRow.notification_job_id)
        .in("status", ["QUEUED", "DUE"]);
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "FOLLOWUP_CANCELLED",
      entityType: "follow_up_schedules",
      entityId: input.followUpId,
    });

    return NextResponse.json({ ok: true });
  }

  if (input.action === "reschedule") {
    if (input.scheduledDate < getTodayIstDateIso()) {
      return NextResponse.json(
        { error: "Follow-up date cannot be in the past (IST)." },
        { status: 400 }
      );
    }

    if (staff.role === "dentist") {
      const { data: existingFollowUp } = await adminDb
        .from("follow_up_schedules")
        .select("dentist_id")
        .eq("id", input.followUpId)
        .maybeSingle();
      if (!existingFollowUp) {
        return NextResponse.json({ error: "Follow-up record not found." }, { status: 404 });
      }
      if (existingFollowUp.dentist_id !== staff.linkedDentistId) {
        return NextResponse.json(
          { error: "Dentists can only reschedule their own assigned follow-ups." },
          { status: 403 }
        );
      }
    }

    const timeNorm =
      input.scheduledTimeIst.length === 5
        ? `${input.scheduledTimeIst}:00`
        : input.scheduledTimeIst;

    const { data: fRow, error: updErr } = await adminDb
      .from("follow_up_schedules")
      .update({
        scheduled_date: input.scheduledDate,
        scheduled_time_ist: timeNorm,
        status: "SCHEDULED",
      })
      .eq("id", input.followUpId)
      .select("*")
      .single();

    if (updErr || !fRow) {
      return NextResponse.json(
        { error: updErr?.message || "Failed to reschedule follow-up." },
        { status: 500 }
      );
    }

    if (fRow.notification_job_id) {
      const nextUtc = new Date(`${input.scheduledDate}T${timeNorm}+05:30`).toISOString();
      await adminDb
        .from("notification_jobs")
        .update({
          scheduled_for: nextUtc,
          status: fRow.requires_consent_verified ? "QUEUED" : "SKIPPED_NO_CONSENT",
        })
        .eq("id", fRow.notification_job_id);
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "FOLLOWUP_RESCHEDULED",
      entityType: "follow_up_schedules",
      entityId: input.followUpId,
      details: { scheduledDate: input.scheduledDate, scheduledTimeIst: timeNorm },
    });

    return NextResponse.json({ ok: true, followUp: fRow });
  }

  // Schedule action: Strictly requires COMPLETED appointment + explicit post-visit consent
  if (input.scheduledDate < getTodayIstDateIso()) {
    return NextResponse.json(
      { error: "Follow-up date cannot be scheduled in the past (IST)." },
      { status: 400 }
    );
  }

  const { data: appt } = await adminDb
    .from("appointments")
    .select("id, patient_id, assigned_dentist_id, booking_ref, status")
    .eq("id", input.appointmentId)
    .maybeSingle();

  if (!appt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  if (staff.role === "dentist" && appt.assigned_dentist_id !== staff.linkedDentistId) {
    return NextResponse.json(
      { error: "Dentists can only schedule follow-ups for their own assigned appointments." },
      { status: 403 }
    );
  }

  if (appt.status !== "COMPLETED") {
    return NextResponse.json(
      {
        error: `Follow-up scheduling is restricted to COMPLETED appointments (current status: ${appt.status}).`,
      },
      { status: 409 }
    );
  }

  // Enforce separate patient post-visit follow-up consent
  const { data: consent } = await adminDb
    .from("communication_consent_records")
    .select("post_visit_followup_consent")
    .eq("patient_id", appt.patient_id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const hasFollowUpConsent = Boolean(consent?.post_visit_followup_consent);
  if (!hasFollowUpConsent) {
    return NextResponse.json(
      {
        error:
          "Patient did not opt into optional post-visit follow-up messages (or withdrew consent). Scheduling blocked.",
      },
      { status: 403 }
    );
  }

  const timeNorm =
    input.scheduledTimeIst.length === 5
      ? `${input.scheduledTimeIst}:00`
      : input.scheduledTimeIst;
  const previewText =
    input.messagePreview ||
    `Post-visit check-in (${appt.booking_ref}): ${input.followUpReason}`;

  const cloudConnected = isWhatsAppCloudConfigured();
  const dedupeKey = `FOLLOWUP:${appt.id}:${input.scheduledDate}:${timeNorm}`;

  const { data: jobRow } = await adminDb
    .from("notification_jobs")
    .upsert(
      {
        appointment_id: appt.id,
        patient_id: appt.patient_id,
        job_type: "POST_VISIT_FOLLOWUP",
        dedupe_key: dedupeKey,
        scheduled_for: new Date(`${input.scheduledDate}T${timeNorm}+05:30`).toISOString(),
        status: cloudConnected ? "QUEUED" : "SIMULATED",
        template_name: input.templateName,
        consent_verified: true,
        payload_preview: previewText,
        last_error: cloudConnected
          ? null
          : "Meta WhatsApp Cloud API not connected (scheduled preview only).",
      },
      { onConflict: "dedupe_key" }
    )
    .select("id")
    .single();

  const { data: saved, error } = await adminDb
    .from("follow_up_schedules")
    .insert({
      appointment_id: appt.id,
      patient_id: appt.patient_id,
      dentist_id: appt.assigned_dentist_id,
      scheduled_date: input.scheduledDate,
      scheduled_time_ist: timeNorm,
      follow_up_reason: input.followUpReason,
      template_name: input.templateName,
      message_preview: previewText,
      notification_job_id: jobRow?.id ?? null,
      requires_consent_verified: true,
      status: "SCHEDULED",
      created_by: staff.id,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "FOLLOWUP_SCHEDULED",
    entityType: "follow_up_schedules",
    entityId: saved.id,
    details: {
      bookingRef: appt.booking_ref,
      templateName: input.templateName,
      scheduledDate: input.scheduledDate,
      scheduledTimeIst: timeNorm,
    },
  });

  return NextResponse.json({
    ok: true,
    followUp: saved,
    cloudConnected,
    consentVerified: true,
  });
}
