import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { checkRateLimit, rateLimitedResponse } from "@/lib/security/rateLimit";
import { hashStatusTrackingToken } from "@/lib/security/trackingToken";
import { formatTime24To12Ist } from "@/lib/timezone/ist";

const StatusQuerySchema = z.union([
  z.object({
    trackingToken: z.string().trim().min(24, "Invalid tracking token.").max(128),
  }),
  z.object({
    bookingRef: z.string().trim().min(5).max(32),
    mobileNumber: z.string().trim().min(10).max(20),
  }),
]);

function normalizeIndianPhoneE164(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  if (/^(\d)\1{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

export type PublicDisplayStatus =
  | "Pending"
  | "Confirmed"
  | "Rescheduled"
  | "Cancelled"
  | "Rejected"
  | "Completed"
  | "No-Show";

function computeDisplayStatus(
  rawStatus: string,
  historyRows: Array<{ new_status: string; note: string | null; changed_at: string }>
): PublicDisplayStatus {
  if (rawStatus === "CANCELLED") return "Cancelled";
  if (rawStatus === "REJECTED") return "Rejected";
  if (rawStatus === "COMPLETED") return "Completed";
  if (rawStatus === "NO_SHOW") return "No-Show";
  if (rawStatus === "PENDING" || rawStatus === "CLARIFICATION_REQUESTED") {
    return "Pending";
  }

  if (rawStatus === "CONFIRMED") {
    const latestConfirmedEvent = [...historyRows]
      .sort((a, b) => b.changed_at.localeCompare(a.changed_at))
      .find((h) => h.new_status === "CONFIRMED");

    if (
      latestConfirmedEvent?.note &&
      /^rescheduled:/i.test(latestConfirmedEvent.note.trim())
    ) {
      return "Rescheduled";
    }
    return "Confirmed";
  }

  return "Pending";
}

/**
 * Public sanitized appointment status tracking endpoint.
 * NEVER exposes patient PII (age, gender, mobile, email, internal notes, or other records).
 */
export async function POST(request: NextRequest) {
  const rateCheck = checkRateLimit(request, "public-appointment-status", 20, 60_000);
  if (!rateCheck.allowed) {
    return rateLimitedResponse(rateCheck.retryAfterSeconds);
  }

  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      {
        configured: false,
        error: "Appointment status backend is not configured yet on this server.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = StatusQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Provide a valid private tracking token OR both Booking Reference and registered +91 mobile number.",
      },
      { status: 400 }
    );
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  let matchedAppt: {
    booking_ref: string;
    status: string;
    requested_date: string;
    confirmed_date: string | null;
    confirmed_time_ist: string | null;
    token_number: number | null;
    assigned_dentist:
      | { full_name: string; specialisation: string }
      | Array<{ full_name: string; specialisation: string }>
      | null;
    status_history: Array<{ new_status: string; note: string | null; changed_at: string }> | null;
    patient?: { mobile_e164: string } | Array<{ mobile_e164: string }> | null;
  } | null = null;

  if ("trackingToken" in parsed.data) {
    const tokenHash = hashStatusTrackingToken(parsed.data.trackingToken);
    const { data: row, error: tokErr } = await adminDb
      .from("appointments")
      .select(
        `
        booking_ref,
        status,
        requested_date,
        confirmed_date,
        confirmed_time_ist,
        token_number,
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name, specialisation),
        status_history:appointment_status_history(new_status, note, changed_at)
      `
      )
      .eq("status_tracking_token_hash", tokenHash)
      .maybeSingle();

    if (
      tokErr &&
      (tokErr.code === "42703" || tokErr.code === "PGRST204") &&
      /status_tracking_token_hash/i.test(tokErr.message || "")
    ) {
      return NextResponse.json(
        {
          error:
            "Private tracking token column is pending database migration 0009. Please use the Booking Ref + Mobile tab.",
        },
        { status: 503 }
      );
    }

    matchedAppt = row;
  } else {
    const mobileE164 = normalizeIndianPhoneE164(parsed.data.mobileNumber);
    if (!mobileE164) {
      return NextResponse.json(
        { error: "Invalid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const { data: row } = await adminDb
      .from("appointments")
      .select(
        `
        booking_ref,
        status,
        requested_date,
        confirmed_date,
        confirmed_time_ist,
        token_number,
        patient:patients(mobile_e164),
        assigned_dentist:dentists!appointments_assigned_dentist_id_fkey(full_name, specialisation),
        status_history:appointment_status_history(new_status, note, changed_at)
      `
      )
      .ilike("booking_ref", parsed.data.bookingRef)
      .maybeSingle();

    const pObj = Array.isArray(row?.patient) ? row?.patient[0] : row?.patient;
    if (row && pObj && pObj.mobile_e164 === mobileE164) {
      matchedAppt = row;
    }
  }

  if (!matchedAppt) {
    return NextResponse.json(
      { error: "No matching appointment found for the provided tracking details." },
      { status: 404 }
    );
  }

  const displayStatus = computeDisplayStatus(
    matchedAppt.status,
    matchedAppt.status_history ?? []
  );

  const isConfirmedScheduleVisible =
    displayStatus === "Confirmed" ||
    displayStatus === "Rescheduled" ||
    displayStatus === "Completed";

  const assignedDentist = Array.isArray(matchedAppt.assigned_dentist)
    ? matchedAppt.assigned_dentist[0]
    : matchedAppt.assigned_dentist;

  return NextResponse.json(
    {
      ok: true,
      bookingRef: matchedAppt.booking_ref,
      status: displayStatus,
      requestedDate: matchedAppt.requested_date,
      confirmedDate: isConfirmedScheduleVisible ? matchedAppt.confirmed_date : null,
      confirmedTimeLabel:
        isConfirmedScheduleVisible && matchedAppt.confirmed_time_ist
          ? `${formatTime24To12Ist(matchedAppt.confirmed_time_ist)} IST`
          : null,
      assignedDentistName: isConfirmedScheduleVisible
        ? assignedDentist?.full_name || null
        : null,
      assignedDentistSpecialisation: isConfirmedScheduleVisible
        ? assignedDentist?.specialisation || null
        : null,
      tokenNumber:
        isConfirmedScheduleVisible && matchedAppt.token_number
          ? matchedAppt.token_number
          : null,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
