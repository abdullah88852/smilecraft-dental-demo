import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import { getTodayIstDateIso } from "@/lib/timezone/ist";

const DentistSchema = z.object({
  type: z.literal("upsert_dentist"),
  id: z.string().trim().min(2).max(64).optional(),
  fullName: z.string().trim().min(2).max(120),
  specialisation: z.string().trim().min(2).max(120),
  qualificationSummary: z.string().trim().max(240).optional(),
  bio: z.string().trim().max(600).optional(),
  languages: z.array(z.string().trim().min(1)).default(["English"]),
  isActive: z.boolean().default(true),
  acceptingRequests: z.boolean().default(true),
  defaultSlotMinutes: z.coerce.number().int().min(10).max(120).default(30),
});

const ScheduleSchema = z.object({
  type: z.literal("upsert_schedule"),
  dentistId: z.string().trim().min(1),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  isWorkingDay: z.boolean(),
  startTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  endTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
});

const ExceptionSchema = z.object({
  type: z.literal("add_exception"),
  dentistId: z.string().trim().nullable().optional(),
  exceptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  exceptionType: z.enum(["holiday", "blocked_slot"]),
  startTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  endTimeIst: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  reason: z.string().trim().max(240).optional(),
});

const DeleteExceptionSchema = z.object({
  type: z.literal("delete_exception"),
  exceptionId: z.string().uuid(),
});

const PayloadSchema = z.discriminatedUnion("type", [
  DentistSchema,
  ScheduleSchema,
  ExceptionSchema,
  DeleteExceptionSchema,
]);

export async function POST(request: NextRequest) {
  const session = await requireStaffSession(["owner", "administrator", "receptionist"]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { staff, adminDb } = session;

  if (input.type === "upsert_dentist") {
    if (!["owner", "administrator"].includes(staff.role)) {
      return NextResponse.json(
        { error: "Only Owner or Administrator can add or edit dentist profiles." },
        { status: 403 }
      );
    }

    const dentistId =
      input.id ||
      `dentist-${input.fullName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 24)}-${Date.now().toString(36).slice(-4)}`;

    const { data, error } = await adminDb
      .from("dentists")
      .upsert(
        {
          id: dentistId,
          slug: dentistId,
          full_name: input.fullName,
          specialisation: input.specialisation,
          qualification_summary:
            input.qualificationSummary || "Clinic Verification Pending",
          bio: input.bio || "",
          languages: input.languages,
          is_active: input.isActive,
          accepting_requests: input.acceptingRequests,
          default_slot_minutes: input.defaultSlotMinutes,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Seed Mon-Sat default schedule if newly inserted
    if (!input.id) {
      const defaults = Array.from({ length: 7 }, (_, dow) => ({
        dentist_id: dentistId,
        day_of_week: dow,
        is_working_day: dow !== 0,
        start_time_ist: "09:30:00",
        end_time_ist: "20:00:00",
      }));
      await adminDb.from("dentist_schedules").upsert(defaults, {
        onConflict: "dentist_id,day_of_week",
      });
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: input.id ? "DENTIST_UPDATED" : "DENTIST_CREATED",
      entityType: "dentists",
      entityId: dentistId,
      details: { fullName: input.fullName, isActive: input.isActive },
    });

    return NextResponse.json({ ok: true, dentist: data });
  }

  if (input.type === "upsert_schedule") {
    const start = input.startTimeIst.length === 5 ? `${input.startTimeIst}:00` : input.startTimeIst;
    const end = input.endTimeIst.length === 5 ? `${input.endTimeIst}:00` : input.endTimeIst;
    if (end <= start) {
      return NextResponse.json(
        { error: "Closing time must be after opening time." },
        { status: 400 }
      );
    }

    const { data, error } = await adminDb
      .from("dentist_schedules")
      .upsert(
        {
          dentist_id: input.dentistId,
          day_of_week: input.dayOfWeek,
          is_working_day: input.isWorkingDay,
          start_time_ist: start,
          end_time_ist: end,
        },
        { onConflict: "dentist_id,day_of_week" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "DENTIST_SCHEDULE_UPDATED",
      entityType: "dentist_schedules",
      entityId: `${input.dentistId}:${input.dayOfWeek}`,
      details: { isWorkingDay: input.isWorkingDay, start, end },
    });

    return NextResponse.json({ ok: true, schedule: data });
  }

  if (input.type === "add_exception") {
    const todayIst = getTodayIstDateIso();
    if (input.exceptionDate < todayIst) {
      return NextResponse.json(
        { error: "Holidays and blocked slots cannot be scheduled on past dates (IST)." },
        { status: 400 }
      );
    }

    const start = input.startTimeIst
      ? input.startTimeIst.length === 5
        ? `${input.startTimeIst}:00`
        : input.startTimeIst
      : null;
    const end = input.endTimeIst
      ? input.endTimeIst.length === 5
        ? `${input.endTimeIst}:00`
        : input.endTimeIst
      : null;

    if (input.exceptionType === "blocked_slot" && (!start || !end || end <= start)) {
      return NextResponse.json(
        { error: "Blocked slots require a valid start and end time range." },
        { status: 400 }
      );
    }

    const { data, error } = await adminDb
      .from("dentist_schedule_exceptions")
      .insert({
        dentist_id: input.dentistId || null,
        exception_date: input.exceptionDate,
        exception_type: input.exceptionType,
        start_time_ist: start,
        end_time_ist: end,
        reason: input.reason || null,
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
      action: "SCHEDULE_EXCEPTION_ADDED",
      entityType: "dentist_schedule_exceptions",
      entityId: data.id,
      details: {
        dentistId: input.dentistId,
        exceptionDate: input.exceptionDate,
        exceptionType: input.exceptionType,
      },
    });

    return NextResponse.json({ ok: true, exception: data });
  }

  // Delete schedule exception
  const { error: delErr } = await adminDb
    .from("dentist_schedule_exceptions")
    .delete()
    .eq("id", input.exceptionId);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "SCHEDULE_EXCEPTION_DELETED",
    entityType: "dentist_schedule_exceptions",
    entityId: input.exceptionId,
  });

  return NextResponse.json({ ok: true });
}
