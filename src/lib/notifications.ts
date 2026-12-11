import type {
  AdminAppointment,
  DemoNotificationRecord,
  ReminderLeadMinutes,
} from "@/data/adminMockData";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Masks fictional demo phone numbers for display in simulated notification logs.
 * Example: "+91 98765 43210" -> "+91 ••••• 43210"
 */
export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "•••• (Demo)";
  const last4 = digits.slice(-4);
  const prefix = phone.trim().startsWith("+91") ? "+91 " : "";
  return `${prefix}••••••${last4} (Demo)`;
}

/**
 * Converts a 12-hour slot like "11:30 AM" or "02:30 PM" to 24h { hour, minute }.
 */
function parseTimeSlot24(timeSlot: string): { hour: number; minute: number } {
  const match = timeSlot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: 10, minute: 0 };
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return { hour, minute };
}

export function buildPendingSlotLabel(timeSlot: string): string {
  return /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.test(timeSlot.trim())
    ? timeSlot
    : "Pending Clinic Assignment";
}

/**
 * Parses an appointment dateIso + timeSlot strictly in Asia/Kolkata (+05:30).
 */
export function parseAppointmentIstDate(
  dateIso: string,
  timeSlot: string
): Date {
  const { hour, minute } = parseTimeSlot24(timeSlot);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${dateIso}T${hh}:${mm}:00+05:30`);
}

export function formatIstDateTime(date: Date): string {
  if (Number.isNaN(date.getTime())) return "Invalid time";
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function formatFriendlyDayMonth(dateIso: string): string {
  const parts = dateIso.split("-").map(Number);
  if (parts.length !== 3) return dateIso;
  const monthIdx = (parts[1] || 1) - 1;
  const dayNum = parts[2] || 1;
  return `${dayNum} ${MONTH_NAMES[monthIdx] ?? ""}`.trim();
}

export interface ReminderCalculation {
  scheduledAtIso: string;
  scheduledLabel: string;
  remainingLabel: string;
  status: DemoNotificationRecord["status"];
}

/**
 * Calculates the exact Asia/Kolkata reminder schedule and simulated status
 * for a demo appointment without setting unreliable background browser timers.
 */
export function calculateDemoReminderSchedule(
  dateIso: string,
  timeSlot: string,
  leadMinutes: ReminderLeadMinutes,
  appointmentStatus: AdminAppointment["status"],
  now: Date = new Date()
): ReminderCalculation {
  const apptDate = parseAppointmentIstDate(dateIso, timeSlot);
  const reminderDate = new Date(apptDate.getTime() - leadMinutes * 60_000);
  const scheduledAtIso = reminderDate.toISOString();
  const scheduledLabel = formatIstDateTime(reminderDate);

  if (appointmentStatus === "Cancelled" || appointmentStatus === "Rejected") {
    return {
      scheduledAtIso,
      scheduledLabel,
      remainingLabel: "Cancelled (appointment inactive)",
      status: "Cancelled",
    };
  }

  if (appointmentStatus === "Completed") {
    return {
      scheduledAtIso,
      scheduledLabel,
      remainingLabel: "Visit completed",
      status: "Completed (Simulated)",
    };
  }

  const diffToReminderMs = reminderDate.getTime() - now.getTime();
  const diffToApptMs = apptDate.getTime() - now.getTime();

  if (diffToApptMs < 0) {
    return {
      scheduledAtIso,
      scheduledLabel,
      remainingLabel: "Appointment window passed",
      status: "Completed (Simulated)",
    };
  }

  if (diffToReminderMs <= 0) {
    const minsLeft = Math.max(1, Math.round(diffToApptMs / 60_000));
    return {
      scheduledAtIso,
      scheduledLabel,
      remainingLabel: `Due now • ${minsLeft}m until visit (IST)`,
      status: "Due (Demo)",
    };
  }

  const totalMins = Math.round(diffToReminderMs / 60_000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  let remainingLabel = "In ";
  if (days > 0) remainingLabel += `${days}d `;
  if (hours > 0 || days > 0) remainingLabel += `${hours}h `;
  remainingLabel += `${mins}m (IST)`;

  return {
    scheduledAtIso,
    scheduledLabel,
    remainingLabel: remainingLabel.trim(),
    status: "Scheduled (Demo)",
  };
}

export function buildSimulatedConfirmationMessage(
  appt: Pick<
    AdminAppointment,
    "patientName" | "dentistName" | "treatmentName" | "dateIso" | "timeSlot"
  >
): string {
  const firstName = appt.patientName.replace(/\s*\(Demo\)\s*/gi, "").trim();
  return [
    `Hello ${firstName}!`,
    "",
    "Your dental appointment at SmileCraft Dental Studio has been approved.",
    "",
    `Dentist: ${appt.dentistName}`,
    `Treatment: ${appt.treatmentName}`,
    `Date: ${formatFriendlyDayMonth(appt.dateIso)}`,
    `Time: ${appt.timeSlot}`,
    "",
    "Thank you for choosing SmileCraft Dental Studio.",
  ].join("\n");
}

export function buildSimulatedReminderMessage(
  appt: Pick<
    AdminAppointment,
    "patientName" | "dentistName" | "treatmentName" | "dateIso" | "timeSlot"
  >,
  leadMinutes: ReminderLeadMinutes
): string {
  const firstName = appt.patientName.replace(/\s*\(Demo\)\s*/gi, "").trim();
  return [
    `Hello ${firstName}!`,
    "",
    `Reminder: Your dental visit at SmileCraft Dental Studio starts in ${leadMinutes} minutes.`,
    "",
    `Dentist: ${appt.dentistName}`,
    `Treatment: ${appt.treatmentName}`,
    `Date: ${formatFriendlyDayMonth(appt.dateIso)}`,
    `Time: ${appt.timeSlot} (IST)`,
    "",
    "(SIMULATED DEMO REMINDER — No real WhatsApp message was sent.)",
  ].join("\n");
}

export function buildSimulatedRescheduleMessage(
  appt: Pick<
    AdminAppointment,
    "patientName" | "dentistName" | "treatmentName" | "dateIso" | "timeSlot"
  >
): string {
  const firstName = appt.patientName.replace(/\s*\(Demo\)\s*/gi, "").trim();
  return [
    `Hello ${firstName}!`,
    "",
    "Your demo dental appointment at SmileCraft Dental Studio has been rescheduled.",
    "",
    `Dentist: ${appt.dentistName}`,
    `Treatment: ${appt.treatmentName}`,
    `Updated Date: ${formatFriendlyDayMonth(appt.dateIso)}`,
    `Updated Time: ${appt.timeSlot} (IST)`,
    "",
    "(SIMULATED DEMO NOTIFICATION — No real WhatsApp message was sent.)",
  ].join("\n");
}

export function buildSimulatedCancellationMessage(
  appt: Pick<
    AdminAppointment,
    "patientName" | "treatmentName" | "dateIso" | "timeSlot"
  >
): string {
  const firstName = appt.patientName.replace(/\s*\(Demo\)\s*/gi, "").trim();
  return [
    `Hello ${firstName},`,
    "",
    `Your demo appointment (${appt.treatmentName}) scheduled for ${formatFriendlyDayMonth(
      appt.dateIso
    )} at ${appt.timeSlot} has been marked Cancelled in the demo portal.`,
    "",
    "(SIMULATED DEMO NOTIFICATION — No real WhatsApp message was sent.)",
  ].join("\n");
}

export function generateDemoNotificationId(existingIds: string[] = []): string {
  const set = new Set(existingIds);
  for (let i = 0; i < 20; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = `NTF-DEMO-${code}`;
    if (!set.has(candidate)) return candidate;
  }
  return `NTF-DEMO-${String(Date.now()).slice(-5)}`;
}
