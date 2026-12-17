/**
 * Asia/Kolkata (IST, UTC+05:30) date and scheduling utilities.
 */

export const CLINIC_TIMEZONE = "Asia/Kolkata";

export function getTodayIstDateIso(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function getCurrentIstMinutes(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function addDaysToIstDateIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

export function getIstDayOfWeek(dateIso: string): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  // 12:00 UTC corresponds safely to 17:30 IST on the exact same calendar date
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  return dt.getUTCDay();
}

export function normalizeTimeToHHMMSS(rawTime: string): string | null {
  const trimmed = rawTime.trim();
  const hhmmss = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(trimmed);
  if (hhmmss) {
    return `${hhmmss[1].padStart(2, "0")}:${hhmmss[2]}:${hhmmss[3] ?? "00"}`;
  }

  const twelveHr = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (!twelveHr) return null;
  let hr = Number(twelveHr[1]);
  const min = twelveHr[2];
  const period = twelveHr[3].toUpperCase();
  if (period === "PM" && hr !== 12) hr += 12;
  if (period === "AM" && hr === 12) hr = 0;
  return `${String(hr).padStart(2, "0")}:${min}:00`;
}

export function formatTime24To12Ist(timeStr: string | null | undefined): string {
  if (!timeStr) return "Pending";
  const norm = normalizeTimeToHHMMSS(timeStr);
  if (!norm) return timeStr;
  const [h, m] = norm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hr12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hr12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export function toIstDate(dateIso: string, timeHHMMSS: string): Date {
  const norm = normalizeTimeToHHMMSS(timeHHMMSS) ?? "10:00:00";
  return new Date(`${dateIso}T${norm}+05:30`);
}

export function subtractMinutesFromIstDateTime(
  dateIso: string,
  timeHHMMSS: string,
  minutesBefore: number
): Date {
  const dt = toIstDate(dateIso, timeHHMMSS);
  return new Date(dt.getTime() - minutesBefore * 60_000);
}

export function formatIstTimestampLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CLINIC_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export interface ClinicIstOpenStatus {
  isOpen: boolean;
  statusLabel: "Open now" | "Closed";
  todayLabel: string;
  todayHours: string;
  detailText: string;
  isSunday: boolean;
}

/**
 * Evaluates current clinic open status in Asia/Kolkata (IST) against
 * standard clinic hours: Mon–Sat 9:30 AM – 8:00 PM IST, Sunday Closed.
 */
export function getIstClinicOpenStatus(now: Date = new Date()): ClinicIstOpenStatus {
  const todayIso = getTodayIstDateIso(now);
  const dow = getIstDayOfWeek(todayIso);
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const todayLabel = dayNames[dow] ?? "Monday";

  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const hour = Number(timeParts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(timeParts.find((p) => p.type === "minute")?.value ?? "0");
  const minutesSinceMidnight = hour * 60 + minute;

  if (dow === 0) {
    return {
      isOpen: false,
      statusLabel: "Closed",
      todayLabel,
      todayHours: "Sample Hours: By Appointment / Closed",
      detailText: "Closed on Sundays (IST). Opens Monday 9:30 AM.",
      isSunday: true,
    };
  }

  const openMinutes = 9 * 60 + 30; // 9:30 AM
  const closeMinutes = 20 * 60; // 8:00 PM
  const isOpen =
    minutesSinceMidnight >= openMinutes && minutesSinceMidnight < closeMinutes;

  return {
    isOpen,
    statusLabel: isOpen ? "Open now" : "Closed",
    todayLabel,
    todayHours: "Sample Hours: 9:30 AM – 8:00 PM",
    detailText: isOpen
      ? "Open today until 8:00 PM IST"
      : minutesSinceMidnight < openMinutes
        ? "Opens today at 9:30 AM IST"
        : "Closed for today · Opens tomorrow 9:30 AM IST",
    isSunday: false,
  };
}
