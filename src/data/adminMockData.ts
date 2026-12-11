import { BOOKING_DENTISTS, BOOKING_TREATMENTS } from "@/data/bookingMockData";
import { toLocalDateIso } from "@/lib/availability";

export type AdminAppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Rejected"
  | "Cancelled"
  | "Completed";

export type AppointmentStatus = AdminAppointmentStatus;

export type NotificationType =
  | "Appointment Confirmation"
  | "Appointment Reminder"
  | "Reschedule Notification"
  | "Cancellation Notification";

export type NotificationDeliveryStatus =
  | "Scheduled (Demo)"
  | "Due (Demo)"
  | "Completed (Simulated)"
  | "Cancelled"
  | "Failed (Simulated)";

export type ReminderLeadMinutes = 60 | 30;

export interface DemoNotificationSettings {
  whatsappConfirmationEnabled: boolean;
  reminderEnabled: boolean;
  reminderLeadMinutes: ReminderLeadMinutes;
}

export interface DemoNotificationRecord {
  id: string;
  bookingRef: string;
  patientName: string;
  recipientMasked: string;
  type: NotificationType;
  scheduledAtIso: string;
  scheduledLabel: string;
  remainingLabel?: string;
  status: NotificationDeliveryStatus;
  messagePreview: string;
  createdAtLabel: string;
  reminderLeadMinutes?: ReminderLeadMinutes;
}

export interface AdminAppointment {
  id: string;
  patientName: string;
  age?: number;
  gender?: string;
  guardianName?: string;
  requiresReceptionVerification?: boolean;
  phone: string;
  email?: string;
  dentistId: string;
  dentistName: string;
  treatmentId: string;
  treatmentName: string;
  dateIso: string;
  timeSlot: string;
  status: AdminAppointmentStatus;
  source: "Seeded Demo Record" | "Website Demo Booking";
  notes?: string;
  appointmentUpdatesConsent?: boolean;
  followUpConsent?: boolean;
  consentRecordedAtIso?: string;
  paymentMode?: string;
  createdAtLabel: string;
}

export type DentistAvailabilityStatus =
  | "Available"
  | "Busy / Limited"
  | "On Leave (Demo)";

export interface AdminDentist {
  id: string;
  name: string;
  specialisation: string;
  qualificationPlaceholder: string;
  workingHours: string;
  availability: DentistAvailabilityStatus;
  photo: string;
  languages: string[];
}

export interface AdminTreatment {
  id: string;
  name: string;
  category: string;
  duration: string;
  activeInDemo: boolean;
  demoFeeRange: string;
}

function offsetDateIso(base: Date, offsetDays: number): string {
  const d = new Date(base);
  d.setDate(base.getDate() + offsetDays);
  return toLocalDateIso(d);
}

export function createInitialAdminDentists(): AdminDentist[] {
  const hoursMap: Record<string, string> = {
    "dentist-1": "09:30 AM – 06:30 PM • Mon–Sat",
    "dentist-2": "11:00 AM – 08:00 PM • Tue–Sat",
    "dentist-3": "09:30 AM – 05:30 PM • Mon, Tue, Thu–Sat",
  };
  const availabilityMap: Record<string, DentistAvailabilityStatus> = {
    "dentist-1": "Available",
    "dentist-2": "Available",
    "dentist-3": "Busy / Limited",
  };

  return BOOKING_DENTISTS.map((d) => ({
    id: d.id,
    name: d.name,
    specialisation: d.specialisation,
    qualificationPlaceholder: d.qualificationPlaceholder,
    workingHours: hoursMap[d.id] ?? "09:30 AM – 06:30 PM • Mon–Sat",
    availability: availabilityMap[d.id] ?? "Available",
    photo: d.image,
    languages: d.languages,
  }));
}

export function createInitialAdminTreatments(): AdminTreatment[] {
  const feeRanges: Record<string, string> = {
    "general-consultation": "₹500 – ₹800 (Demo Placeholder)",
    "dental-cleaning": "₹1,200 – ₹2,000 (Demo Placeholder)",
    "root-canal-consultation": "₹600 – ₹1,000 (Demo Placeholder)",
    "braces-consultation": "₹800 – ₹1,200 (Demo Placeholder)",
    "clear-aligners": "₹1,000 – ₹1,500 (Demo Placeholder)",
    "dental-implant-consultation": "₹1,000 – ₹1,500 (Demo Placeholder)",
    "dental-crowns": "₹800 – ₹1,200 (Demo Placeholder)",
    "teeth-whitening": "₹6,500 – ₹9,500 (Demo Placeholder)",
    "cosmetic-dentistry": "₹1,000 – ₹2,000 (Demo Placeholder)",
    "pediatric-dental-consultation": "₹500 – ₹900 (Demo Placeholder)",
    other: "Custom Estimate (Demo Placeholder)",
  };

  return BOOKING_TREATMENTS.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category,
    duration: t.duration,
    activeInDemo: true,
    demoFeeRange: feeRanges[t.id] ?? "Demo Estimate Pending",
  }));
}

export function createInitialMockAppointments(
  now: Date = new Date()
): AdminAppointment[] {
  const today = offsetDateIso(now, 0);
  const plus1 = offsetDateIso(now, 1);
  const plus2 = offsetDateIso(now, 2);
  const plus3 = offsetDateIso(now, 3);
  const plus5 = offsetDateIso(now, 5);
  const minus1 = offsetDateIso(now, -1);
  const minus2 = offsetDateIso(now, -2);

  return [
    {
      id: "SC-DEMO-4108",
      patientName: "Aarav Deshmukh (Demo)",
      phone: "+91 90000 11201",
      email: "aarav.demo@example.com",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "dental-cleaning",
      treatmentName: "Dental Cleaning",
      dateIso: today,
      timeSlot: "10:00 AM",
      status: "Confirmed",
      source: "Seeded Demo Record",
      createdAtLabel: "Today • 08:45 AM",
    },
    {
      id: "SC-DEMO-4109",
      patientName: "Ananya Krishnan (Demo)",
      phone: "+91 90000 22314",
      email: "ananya.demo@example.com",
      dentistId: "dentist-2",
      dentistName: "Dr. [Placeholder Name 02]",
      treatmentId: "root-canal-consultation",
      treatmentName: "Root Canal Consultation",
      dateIso: today,
      timeSlot: "11:30 AM",
      status: "Pending",
      source: "Seeded Demo Record",
      notes: "Morning callback preferred (fictional demo note)",
      createdAtLabel: "Today • 09:15 AM",
    },
    {
      id: "SC-DEMO-4110",
      patientName: "Karthikeya Reddy (Demo)",
      phone: "+91 90000 33425",
      dentistId: "dentist-3",
      dentistName: "Dr. [Placeholder Name 03]",
      treatmentId: "braces-consultation",
      treatmentName: "Braces Consultation",
      dateIso: today,
      timeSlot: "02:30 PM",
      status: "Confirmed",
      source: "Seeded Demo Record",
      createdAtLabel: "Yesterday • 06:20 PM",
    },
    {
      id: "SC-DEMO-4111",
      patientName: "Sana Mirza (Demo)",
      phone: "+91 90000 44536",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "teeth-whitening",
      treatmentName: "Teeth Whitening",
      dateIso: today,
      timeSlot: "04:00 PM",
      status: "Cancelled",
      source: "Seeded Demo Record",
      createdAtLabel: "Yesterday • 04:10 PM",
    },
    {
      id: "SC-DEMO-4112",
      patientName: "Vikramaditya Joshi (Demo)",
      phone: "+91 90000 55647",
      email: "vikram.demo@example.com",
      dentistId: "dentist-2",
      dentistName: "Dr. [Placeholder Name 02]",
      treatmentId: "dental-implant-consultation",
      treatmentName: "Dental Implant Consultation",
      dateIso: plus1,
      timeSlot: "10:30 AM",
      status: "Pending",
      source: "Seeded Demo Record",
      createdAtLabel: "Today • 10:02 AM",
    },
    {
      id: "SC-DEMO-4113",
      patientName: "Neha Kulkarni (Demo)",
      phone: "+91 90000 66758",
      dentistId: "dentist-3",
      dentistName: "Dr. [Placeholder Name 03]",
      treatmentId: "pediatric-dental-consultation",
      treatmentName: "Pediatric Dental Consultation",
      dateIso: plus1,
      timeSlot: "02:00 PM",
      status: "Confirmed",
      source: "Seeded Demo Record",
      createdAtLabel: "2 days ago",
    },
    {
      id: "SC-DEMO-4114",
      patientName: "Rohan Sharma (Demo)",
      phone: "+91 90000 77869",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "general-consultation",
      treatmentName: "General Consultation",
      dateIso: plus2,
      timeSlot: "11:00 AM",
      status: "Pending",
      source: "Seeded Demo Record",
      createdAtLabel: "Today • 11:10 AM",
    },
    {
      id: "SC-DEMO-4115",
      patientName: "Divya Goud (Demo)",
      phone: "+91 90000 88970",
      email: "divya.demo@example.com",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "cosmetic-dentistry",
      treatmentName: "Cosmetic Dentistry",
      dateIso: plus3,
      timeSlot: "03:00 PM",
      status: "Confirmed",
      source: "Seeded Demo Record",
      createdAtLabel: "Yesterday",
    },
    {
      id: "SC-DEMO-4116",
      patientName: "Arjun Varma (Demo)",
      phone: "+91 90000 99081",
      dentistId: "dentist-2",
      dentistName: "Dr. [Placeholder Name 02]",
      treatmentId: "other",
      treatmentName: "Other",
      dateIso: plus5,
      timeSlot: "12:00 PM",
      status: "Rejected",
      source: "Seeded Demo Record",
      createdAtLabel: "3 days ago",
    },
    {
      id: "SC-DEMO-4105",
      patientName: "Meghna Patel (Demo)",
      phone: "+91 90000 10293",
      dentistId: "dentist-3",
      dentistName: "Dr. [Placeholder Name 03]",
      treatmentId: "dental-cleaning",
      treatmentName: "Dental Cleaning",
      dateIso: minus1,
      timeSlot: "10:00 AM",
      status: "Completed",
      source: "Seeded Demo Record",
      createdAtLabel: "4 days ago",
    },
    {
      id: "SC-DEMO-4102",
      patientName: "Pranav Iyer (Demo)",
      phone: "+91 90000 20394",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "general-consultation",
      treatmentName: "General Consultation",
      dateIso: minus2,
      timeSlot: "04:00 PM",
      status: "Cancelled",
      source: "Seeded Demo Record",
      createdAtLabel: "5 days ago",
    },
  ];
}

export const DEFAULT_NOTIFICATION_SETTINGS: DemoNotificationSettings = {
  whatsappConfirmationEnabled: true,
  reminderEnabled: true,
  reminderLeadMinutes: 60,
};

export function createInitialNotificationLogs(
  now: Date = new Date()
): DemoNotificationRecord[] {
  const today = offsetDateIso(now, 0);
  const plus1 = offsetDateIso(now, 1);
  const plus3 = offsetDateIso(now, 3);
  const minus1 = offsetDateIso(now, -1);

  return [
    {
      id: "NTF-DEMO-9001",
      bookingRef: "SC-DEMO-4108",
      patientName: "Aarav Deshmukh (Demo)",
      recipientMasked: "+91 ••••••1201 (Demo)",
      type: "Appointment Confirmation",
      scheduledAtIso: `${today}T08:46:00+05:30`,
      scheduledLabel: `${today} • 08:46 AM IST`,
      status: "Completed (Simulated)",
      messagePreview:
        "Hello Aarav Deshmukh!\n\nYour dental appointment at SmileCraft Dental Studio has been approved.\n\nDentist: Dr. [Placeholder Name 01]\nTreatment: Dental Cleaning\nDate: Today\nTime: 10:00 AM\n\nThank you for choosing SmileCraft Dental Studio.",
      createdAtLabel: "Today • 08:46 AM",
    },
    {
      id: "NTF-DEMO-9002",
      bookingRef: "SC-DEMO-4113",
      patientName: "Neha Kulkarni (Demo)",
      recipientMasked: "+91 ••••••6758 (Demo)",
      type: "Appointment Reminder",
      scheduledAtIso: `${plus1}T13:00:00+05:30`,
      scheduledLabel: `${plus1} • 01:00 PM IST`,
      remainingLabel: "60m before visit (IST Demo)",
      status: "Scheduled (Demo)",
      reminderLeadMinutes: 60,
      messagePreview:
        "Hello Neha Kulkarni!\n\nReminder: Your dental visit at SmileCraft Dental Studio starts in 60 minutes.\n\nDentist: Dr. [Placeholder Name 03]\nTreatment: Pediatric Dental Consultation\nTime: 02:00 PM (IST)",
      createdAtLabel: "Seeded Demo Schedule",
    },
    {
      id: "NTF-DEMO-9003",
      bookingRef: "SC-DEMO-4115",
      patientName: "Divya Goud (Demo)",
      recipientMasked: "+91 ••••••8970 (Demo)",
      type: "Appointment Reminder",
      scheduledAtIso: `${plus3}T14:00:00+05:30`,
      scheduledLabel: `${plus3} • 02:00 PM IST`,
      remainingLabel: "60m before visit (IST Demo)",
      status: "Scheduled (Demo)",
      reminderLeadMinutes: 60,
      messagePreview:
        "Hello Divya Goud!\n\nReminder: Your dental visit at SmileCraft Dental Studio starts in 60 minutes.\n\nDentist: Dr. [Placeholder Name 01]\nTreatment: Cosmetic Dentistry\nTime: 03:00 PM (IST)",
      createdAtLabel: "Seeded Demo Schedule",
    },
    {
      id: "NTF-DEMO-9004",
      bookingRef: "SC-DEMO-4111",
      patientName: "Sana Mirza (Demo)",
      recipientMasked: "+91 ••••••4536 (Demo)",
      type: "Cancellation Notification",
      scheduledAtIso: `${today}T09:00:00+05:30`,
      scheduledLabel: `${today} • 09:00 AM IST`,
      status: "Cancelled",
      messagePreview:
        "Hello Sana Mirza,\n\nYour demo appointment (Teeth Whitening) has been marked Cancelled in the demo portal.",
      createdAtLabel: "Yesterday • 04:12 PM",
    },
    {
      id: "NTF-DEMO-9005",
      bookingRef: "SC-DEMO-4105",
      patientName: "Meghna Patel (Demo)",
      recipientMasked: "+91 ••••••0293 (Demo)",
      type: "Appointment Confirmation",
      scheduledAtIso: `${minus1}T09:30:00+05:30`,
      scheduledLabel: `${minus1} • 09:30 AM IST`,
      status: "Completed (Simulated)",
      messagePreview:
        "Hello Meghna Patel!\n\nYour dental appointment at SmileCraft Dental Studio has been approved.",
      createdAtLabel: "4 days ago",
    },
    {
      id: "NTF-DEMO-9006",
      bookingRef: "SC-DEMO-4102",
      patientName: "Pranav Iyer (Demo)",
      recipientMasked: "+91 ••••••0394 (Demo)",
      type: "Appointment Reminder",
      scheduledAtIso: `${today}T08:15:00+05:30`,
      scheduledLabel: `${today} • 08:15 AM IST`,
      status: "Failed (Simulated)",
      messagePreview:
        "Simulated failure preview example for offline demo contact fallback.",
      createdAtLabel: "5 days ago",
    },
  ];
}
