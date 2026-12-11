import type {
  AdminAppointment,
  AdminAppointmentStatus,
  AdminDentist,
  AdminTreatment,
  DemoNotificationRecord,
  DemoNotificationSettings,
  DentistAvailabilityStatus,
  NotificationDeliveryStatus,
  NotificationType,
} from "@/data/adminMockData";

export const DEMO_STORAGE_KEYS = {
  appointments: "smilecraft_demo_appointments_v1",
  dentists: "smilecraft_demo_dentists_v1",
  treatments: "smilecraft_demo_treatments_v1",
  notifications: "smilecraft_demo_notifications_v1",
  notificationSettings: "smilecraft_demo_notification_settings_v1",
} as const;

const VALID_APPOINTMENT_STATUSES = new Set<AdminAppointmentStatus>([
  "Pending",
  "Confirmed",
  "Rejected",
  "Cancelled",
  "Completed",
]);

const VALID_DENTIST_AVAILABILITY = new Set<DentistAvailabilityStatus>([
  "Available",
  "Busy / Limited",
  "On Leave (Demo)",
]);

const VALID_NOTIFICATION_TYPES = new Set<NotificationType>([
  "Appointment Confirmation",
  "Appointment Reminder",
  "Reschedule Notification",
  "Cancellation Notification",
]);

const VALID_NOTIFICATION_STATUSES = new Set<NotificationDeliveryStatus>([
  "Scheduled (Demo)",
  "Due (Demo)",
  "Completed (Simulated)",
  "Cancelled",
  "Failed (Simulated)",
]);

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function isValidAppointment(val: unknown): val is AdminAppointment {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === "string" &&
    val.id.trim().length > 0 &&
    typeof val.patientName === "string" &&
    val.patientName.trim().length > 0 &&
    typeof val.phone === "string" &&
    typeof val.dentistId === "string" &&
    typeof val.dentistName === "string" &&
    typeof val.treatmentId === "string" &&
    typeof val.treatmentName === "string" &&
    typeof val.dateIso === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(val.dateIso) &&
    typeof val.timeSlot === "string" &&
    VALID_APPOINTMENT_STATUSES.has(val.status as AdminAppointmentStatus) &&
    (val.source === "Seeded Demo Record" || val.source === "Website Demo Booking") &&
    typeof val.createdAtLabel === "string"
  );
}

export function isValidDentist(val: unknown): val is AdminDentist {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === "string" &&
    val.id.trim().length > 0 &&
    typeof val.name === "string" &&
    val.name.trim().length > 0 &&
    typeof val.specialisation === "string" &&
    typeof val.qualificationPlaceholder === "string" &&
    typeof val.workingHours === "string" &&
    VALID_DENTIST_AVAILABILITY.has(
      val.availability as DentistAvailabilityStatus
    ) &&
    typeof val.photo === "string" &&
    Array.isArray(val.languages) &&
    val.languages.every((l) => typeof l === "string")
  );
}

export function isValidTreatment(val: unknown): val is AdminTreatment {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === "string" &&
    val.id.trim().length > 0 &&
    typeof val.name === "string" &&
    typeof val.category === "string" &&
    typeof val.duration === "string" &&
    typeof val.activeInDemo === "boolean" &&
    typeof val.demoFeeRange === "string"
  );
}

export function isValidNotificationRecord(
  val: unknown
): val is DemoNotificationRecord {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === "string" &&
    val.id.trim().length > 0 &&
    typeof val.bookingRef === "string" &&
    typeof val.patientName === "string" &&
    typeof val.recipientMasked === "string" &&
    VALID_NOTIFICATION_TYPES.has(val.type as NotificationType) &&
    typeof val.scheduledAtIso === "string" &&
    typeof val.scheduledLabel === "string" &&
    VALID_NOTIFICATION_STATUSES.has(
      val.status as NotificationDeliveryStatus
    ) &&
    typeof val.messagePreview === "string" &&
    typeof val.createdAtLabel === "string"
  );
}

export function isValidNotificationSettings(
  val: unknown
): val is DemoNotificationSettings {
  if (!isRecord(val)) return false;
  return (
    typeof val.whatsappConfirmationEnabled === "boolean" &&
    typeof val.reminderEnabled === "boolean" &&
    (val.reminderLeadMinutes === 60 || val.reminderLeadMinutes === 30)
  );
}

export interface StorageLoadResult<T> {
  items: T[];
  corrupted: boolean;
  foundKey: boolean;
}

export function safeLoadArrayFromStorage<T>(
  key: string,
  validator: (item: unknown) => item is T,
  fallbackFactory: () => T[]
): StorageLoadResult<T> {
  if (typeof window === "undefined") {
    return { items: fallbackFactory(), corrupted: false, foundKey: false };
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { items: fallbackFactory(), corrupted: false, foundKey: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const defaults = fallbackFactory();
      safeSaveArrayToStorage(key, defaults);
      return { items: defaults, corrupted: true, foundKey: true };
    }

    const validItems = parsed.filter(validator);
    if (parsed.length > 0 && validItems.length !== parsed.length) {
      const recovered = validItems.length > 0 ? validItems : fallbackFactory();
      safeSaveArrayToStorage(key, recovered);
      return { items: recovered, corrupted: true, foundKey: true };
    }

    return { items: validItems, corrupted: false, foundKey: true };
  } catch {
    const defaults = fallbackFactory();
    safeSaveArrayToStorage(key, defaults);
    return { items: defaults, corrupted: true, foundKey: true };
  }
}

export function safeSaveArrayToStorage<T>(key: string, items: T[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function safeLoadObjectFromStorage<T>(
  key: string,
  validator: (item: unknown) => item is T,
  fallbackFactory: () => T
): { value: T; corrupted: boolean; foundKey: boolean } {
  if (typeof window === "undefined") {
    return { value: fallbackFactory(), corrupted: false, foundKey: false };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { value: fallbackFactory(), corrupted: false, foundKey: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!validator(parsed)) {
      const fallback = fallbackFactory();
      safeSaveObjectToStorage(key, fallback);
      return { value: fallback, corrupted: true, foundKey: true };
    }
    return { value: parsed, corrupted: false, foundKey: true };
  } catch {
    const fallback = fallbackFactory();
    safeSaveObjectToStorage(key, fallback);
    return { value: fallback, corrupted: true, foundKey: true };
  }
}

export function safeSaveObjectToStorage<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
