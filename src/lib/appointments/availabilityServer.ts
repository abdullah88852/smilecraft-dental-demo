import type { SupabaseClient } from "@supabase/supabase-js";
import { getIstDayOfWeek } from "@/lib/timezone/ist";
import {
  evaluateSlotAvailability,
  type AvailabilityAppointment,
  type AvailabilityDentist,
  type AvailabilityException,
  type AvailabilitySchedule,
} from "./availability";

export async function verifyServerSlotAvailability(params: {
  adminDb: SupabaseClient;
  assignedDentistId: string;
  confirmedDate: string;
  timeHHMMSS: string;
  durationMinutes?: number;
  excludeAppointmentId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const {
    adminDb,
    assignedDentistId,
    confirmedDate,
    timeHHMMSS,
    durationMinutes = 30,
    excludeAppointmentId,
  } = params;

  const dow = getIstDayOfWeek(confirmedDate);

  const [
    { data: dentistRow },
    { data: schedRows },
    { data: exceptionRows },
    { data: confirmedRows },
  ] = await Promise.all([
    adminDb
      .from("dentists")
      .select("id, full_name, is_active, default_slot_minutes")
      .eq("id", assignedDentistId)
      .maybeSingle(),
    adminDb
      .from("dentist_schedules")
      .select("dentist_id, day_of_week, is_working_day, start_time_ist, end_time_ist")
      .eq("dentist_id", assignedDentistId)
      .eq("day_of_week", dow),
    adminDb
      .from("dentist_schedule_exceptions")
      .select("id, dentist_id, exception_date, exception_type, start_time_ist, end_time_ist, reason")
      .eq("exception_date", confirmedDate),
    adminDb
      .from("appointments")
      .select("id, booking_ref, assigned_dentist_id, confirmed_date, confirmed_time_ist, duration_minutes, status")
      .eq("assigned_dentist_id", assignedDentistId)
      .eq("confirmed_date", confirmedDate)
      .eq("status", "CONFIRMED"),
  ]);

  const check = evaluateSlotAvailability({
    dentist: (dentistRow as AvailabilityDentist | null) ?? undefined,
    dentistId: assignedDentistId,
    dateIso: confirmedDate,
    timeStr: timeHHMMSS,
    durationMinutes,
    excludeAppointmentId,
    schedules: (schedRows ?? []) as AvailabilitySchedule[],
    exceptions: (exceptionRows ?? []) as AvailabilityException[],
    appointments: (confirmedRows ?? []) as AvailabilityAppointment[],
  });

  if (!check.ok) {
    return { ok: false, error: check.reason };
  }

  return { ok: true };
}
