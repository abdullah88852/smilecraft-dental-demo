import {
  BASE_TIME_SLOTS,
  BOOKING_DENTISTS,
  BOOKING_TREATMENTS,
} from "@/data/bookingMockData";

export interface CalendarDayCell {
  dateIso: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isPast: boolean;
  isToday: boolean;
  isAvailable: boolean;
  isFullyBookedDemo: boolean;
  unavailableReason?: string;
}

export interface TimeSlotOption {
  time: string;
  period: "Morning" | "Afternoon";
  isAvailable: boolean;
  isPastTime: boolean;
  reason?: string;
}

export function toLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateIso(dateIso: string): Date {
  const [y, m, d] = dateIso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateHuman(dateIso: string | null): string {
  if (!dateIso) return "Not selected";
  const date = parseDateIso(dateIso);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Deterministic hash helper so fictional availability remains consistent
 * across renders and easily replaceable by a Supabase query later.
 */
function deterministicSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) % 997;
  }
  return hash;
}

/**
 * Marks occasional future dates as "Demo Full" (still selectable? No—or wait:
 * if we keep 1 fictional fully-booked date selectable on calendar OR show
 * a toggle/date with 0 slots, users can see both unavailable dates on calendar
 * and empty availability state if slots become unavailable).
 * Let's mark:
 * - Past dates: disabled
 * - Sundays: Clinic closed (disabled)
 * - Dentist off-days: Dentist unavailable (disabled)
 * - Every 9th day of the month (if future & open): "0 slots left (Demo)" —
 *   clickable ONLY if we want empty state OR disabled on calendar + we also
 *   support a "fully booked" state on the 5th day from today if no slots remain!
 * Actually, making the 6th day from today selectable with "Limited / Check Slots"
 * that yields empty slots (so the user can experience the Empty Availability State
 * in Step 4 and click "Jump to Next Available Date") is awesome UX!
 */
export function isDemoFullDay(dateIso: string, todayIso: string): boolean {
  const today = parseDateIso(todayIso);
  const fullDay = new Date(today);
  fullDay.setDate(today.getDate() + 6);
  // If that 6th day is a Sunday, shift to 7th day
  if (fullDay.getDay() === 0) {
    fullDay.setDate(fullDay.getDate() + 1);
  }
  return dateIso === toLocalDateIso(fullDay);
}

export function getCalendarDaysForMonth(
  year: number,
  month: number, // 0-indexed
  dentistId: string | null,
  now: Date
): CalendarDayCell[] {
  const todayIso = toLocalDateIso(now);
  const dentist = BOOKING_DENTISTS.find((d) => d.id === dentistId);
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalendarDayCell[] = [];

  // Leading empty cells from previous month
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = startWeekday - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const prevDate = new Date(year, month - 1, dayNum);
    cells.push({
      dateIso: toLocalDateIso(prevDate),
      dayNumber: dayNum,
      isCurrentMonth: false,
      isPast: true,
      isToday: false,
      isAvailable: false,
      isFullyBookedDemo: false,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const current = new Date(year, month, day);
    const dateIso = toLocalDateIso(current);
    const weekday = current.getDay();
    const isPast = dateIso < todayIso;
    const isToday = dateIso === todayIso;
    const isStudioClosed = weekday === 0;
    const isDentistOff = dentist
      ? dentist.unavailableWeekdays.includes(weekday)
      : false;
    const isFullyBookedDemo =
      !isPast && !isStudioClosed && !isDentistOff && isDemoFullDay(dateIso, todayIso);

    let isAvailable = !isPast && !isStudioClosed && !isDentistOff;
    let unavailableReason: string | undefined;

    if (isPast) {
      unavailableReason = "Past date";
    } else if (isStudioClosed) {
      unavailableReason = "Studio closed on Sundays (Demo)";
    } else if (isDentistOff) {
      unavailableReason = "Dentist not scheduled on this weekday (Demo)";
    } else if (isToday) {
      // Check if any time slots remain today
      const todaySlots = getTimeSlotsForDate(dateIso, dentistId, now);
      const hasOpenToday = todaySlots.some((s) => s.isAvailable);
      if (!hasOpenToday) {
        isAvailable = false;
        unavailableReason = "No remaining slots today";
      }
    }

    cells.push({
      dateIso,
      dayNumber: day,
      isCurrentMonth: true,
      isPast,
      isToday,
      isAvailable,
      isFullyBookedDemo,
      unavailableReason,
    });
  }

  // Trailing cells to complete 6-row or 5-row grid cleanly
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let i = 1; i <= needed; i++) {
      const nextDate = new Date(year, month + 1, i);
      cells.push({
        dateIso: toLocalDateIso(nextDate),
        dayNumber: i,
        isCurrentMonth: false,
        isPast: false,
        isToday: false,
        isAvailable: false,
        isFullyBookedDemo: false,
      });
    }
  }

  return cells;
}

export function getTimeSlotsForDate(
  dateIso: string | null,
  dentistId: string | null,
  now: Date
): TimeSlotOption[] {
  if (!dateIso) return [];

  const todayIso = toLocalDateIso(now);
  const isToday = dateIso === todayIso;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Simulated fully booked day for testing Empty Availability State
  if (isDemoFullDay(dateIso, todayIso)) {
    return BASE_TIME_SLOTS.map((slot) => ({
      time: slot.time,
      period: slot.period,
      isAvailable: false,
      isPastTime: false,
      reason: "Demo slot unavailable",
    }));
  }

  const seed = deterministicSeed(`${dateIso}-${dentistId || "any"}`);

  return BASE_TIME_SLOTS.map((slot, index) => {
    const slotMinutes = slot.hour24 * 60 + slot.minute;
    // Require at least 30 minutes buffer if booking today
    const isPastTime = isToday && slotMinutes <= currentMinutes + 30;

    // Deterministic demo unavailability (~2-3 slots per day), while guaranteeing
    // at least several slots remain open on normal available days
    const isDemoReserved =
      !isPastTime && ((seed + index * 3) % 5 === 0 || (seed + index) % 7 === 0);

    return {
      time: slot.time,
      period: slot.period,
      isAvailable: !isPastTime && !isDemoReserved,
      isPastTime,
      reason: isPastTime
        ? "Past time"
        : isDemoReserved
        ? "Unavailable (Demo)"
        : undefined,
    };
  });
}

export function findNextAvailableDate(
  fromDateIso: string,
  dentistId: string | null,
  now: Date
): string | null {
  const start = parseDateIso(fromDateIso);
  const todayIso = toLocalDateIso(now);
  const dentist = BOOKING_DENTISTS.find((d) => d.id === dentistId);

  for (let offset = 1; offset <= 21; offset++) {
    const candidate = new Date(start);
    candidate.setDate(start.getDate() + offset);
    const iso = toLocalDateIso(candidate);
    const weekday = candidate.getDay();

    if (iso < todayIso) continue;
    if (weekday === 0) continue;
    if (dentist && dentist.unavailableWeekdays.includes(weekday)) continue;
    if (isDemoFullDay(iso, todayIso)) continue;

    const slots = getTimeSlotsForDate(iso, dentistId, now);
    if (slots.some((s) => s.isAvailable)) {
      return iso;
    }
  }
  return null;
}

const EXTRA_TREATMENT_ALIASES: Record<string, string> = {
  "clear-aligners": "braces-consultation",
  "dental-crowns": "cosmetic-dentistry",
};

export function resolveInitialTreatmentId(param: string | null): string | null {
  if (!param) return null;
  const direct = BOOKING_TREATMENTS.find((t) => t.id === param);
  if (direct) return direct.id;
  const mapped = BOOKING_TREATMENTS.find((t) => t.homeTreatmentId === param);
  if (mapped) return mapped.id;
  return EXTRA_TREATMENT_ALIASES[param] ?? null;
}

export function resolveInitialDentistId(param: string | null): string | null {
  if (!param) return null;
  const found = BOOKING_DENTISTS.find((d) => d.id === param);
  return found ? found.id : null;
}

export function generateDemoBookingReference(
  existingIds: string[] = []
): string {
  const existingSet = new Set(existingIds);
  for (let attempt = 0; attempt < 25; attempt++) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `SC-DEMO-${digits}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  const timeSuffix = String(Date.now()).slice(-5);
  return `SC-DEMO-${timeSuffix}`;
}
