/**
 * Generates and downloads an RFC 5545 .ics calendar file for an appointment request
 * in Asia/Kolkata (IST, UTC+05:30).
 */
export function buildAppointmentIcsContent(input: {
  bookingRef: string;
  patientName: string;
  dentistName: string;
  treatmentName?: string;
  dateIso: string;
  timeSlotLabel?: string;
  locationText?: string;
}): string {
  const [y, m, d] = input.dateIso.split("-").map(Number);

  // Parse 12-hour slot e.g. "10:15 AM" or fallback to 10:00 AM
  let hour24 = 10;
  let minute = 0;
  if (input.timeSlotLabel) {
    const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(input.timeSlotLabel.trim());
    if (match) {
      hour24 = Number(match[1]);
      minute = Number(match[2]);
      const period = match[3].toUpperCase();
      if (period === "PM" && hour24 !== 12) hour24 += 12;
      if (period === "AM" && hour24 === 12) hour24 = 0;
    }
  }

  // Convert IST local time -> UTC for clean portable DTSTART/DTEND
  const startUtc = new Date(Date.UTC(y, (m || 1) - 1, d || 1, hour24, minute) - 330 * 60_000);
  const endUtc = new Date(startUtc.getTime() + 45 * 60_000);

  const fmtUtc = (dt: Date) =>
    `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, "0")}${String(
      dt.getUTCDate()
    ).padStart(2, "0")}T${String(dt.getUTCHours()).padStart(2, "0")}${String(
      dt.getUTCMinutes()
    ).padStart(2, "0")}00Z`;

  const nowStamp = fmtUtc(new Date());
  const escapeIcs = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  const summary = escapeIcs(
    `Dental Visit Request (${input.bookingRef}) - SmileCraft Dental Studio`
  );
  const description = escapeIcs(
    [
      `Reference: ${input.bookingRef} (Pending clinic confirmation)`,
      `Patient: ${input.patientName}`,
      input.treatmentName ? `Care focus: ${input.treatmentName}` : null,
      `Preferred clinician: ${input.dentistName}`,
      input.timeSlotLabel ? `Requested time: ${input.timeSlotLabel} IST` : null,
      "Note: Payment is settled at the clinic after consultation.",
    ]
      .filter(Boolean)
      .join("\\n")
  );
  const location = escapeIcs(input.locationText || "SmileCraft Dental Studio, Hyderabad, India");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SmileCraft Dental Studio//Appointment Request//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${input.bookingRef}@smilecraft.demo`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${fmtUtc(startUtc)}`,
    `DTEND:${fmtUtc(endUtc)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    "STATUS:TENTATIVE",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadAppointmentIcs(input: Parameters<typeof buildAppointmentIcsContent>[0]): void {
  const ics = buildAppointmentIcsContent(input);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `SmileCraft-${input.bookingRef}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
