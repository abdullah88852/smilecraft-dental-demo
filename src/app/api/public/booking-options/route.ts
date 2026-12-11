import { NextResponse } from "next/server";
import { hasPublicSupabaseConfig, hasServiceRoleConfig } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { BOOKING_DENTISTS } from "@/data/bookingMockData";

export async function GET() {
  if (!hasPublicSupabaseConfig() || !hasServiceRoleConfig()) {
    return NextResponse.json({
      configured: false,
      dentists: BOOKING_DENTISTS.map((d) => ({
        id: d.id,
        full_name: d.name,
        specialisation: d.specialisation,
        photo_url: d.image,
        bio: d.bio,
        languages: d.languages,
        unavailableWeekdays: d.unavailableWeekdays,
      })),
      holidays: [],
    });
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ configured: false, dentists: [], holidays: [] });
  }

  const [{ data: dentists }, { data: schedules }, { data: holidays }] =
    await Promise.all([
      adminDb
        .from("dentists")
        .select("id, full_name, specialisation, photo_url")
        .eq("is_active", true)
        .eq("accepting_requests", true)
        .order("id"),
      adminDb
        .from("dentist_schedules")
        .select("dentist_id, day_of_week, is_working_day")
        .eq("is_working_day", false),
      adminDb
        .from("dentist_schedule_exceptions")
        .select("dentist_id, exception_date, reason")
        .eq("exception_type", "holiday")
        .gte("exception_date", new Date().toISOString().slice(0, 10)),
    ]);

  const mappedDentists = (dentists ?? []).map((d) => ({
    ...d,
    unavailableWeekdays: (schedules ?? [])
      .filter((s) => s.dentist_id === d.id)
      .map((s) => s.day_of_week),
  }));

  return NextResponse.json({
    configured: true,
    dentists: mappedDentists,
    holidays: holidays ?? [],
  });
}
