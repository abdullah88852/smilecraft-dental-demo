"use client";

import type {
  AdminAppointmentStatus,
  DentistAvailabilityStatus,
  NotificationDeliveryStatus,
} from "@/data/adminMockData";

export function AppointmentStatusBadge({
  status,
}: {
  status: AdminAppointmentStatus;
}) {
  const styles: Record<AdminAppointmentStatus, string> = {
    Pending: "bg-amber-50 text-amber-800 border-amber-200",
    Confirmed: "bg-teal-50 text-teal-800 border-teal-200",
    Completed: "bg-sky-50 text-sky-800 border-sky-200",
    Cancelled: "bg-slate-100 text-slate-700 border-slate-300",
    Rejected: "bg-rose-50 text-rose-800 border-rose-200",
  };

  const dotColors: Record<AdminAppointmentStatus, string> = {
    Pending: "bg-amber-500",
    Confirmed: "bg-teal-600",
    Completed: "bg-sky-600",
    Cancelled: "bg-slate-400",
    Rejected: "bg-rose-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${styles[status]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotColors[status]}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}

export function DentistAvailabilityBadge({
  availability,
}: {
  availability: DentistAvailabilityStatus;
}) {
  const styles: Record<DentistAvailabilityStatus, string> = {
    Available: "bg-teal-50 text-teal-800 border-teal-200",
    "Busy / Limited": "bg-amber-50 text-amber-800 border-amber-200",
    "On Leave (Demo)": "bg-slate-100 text-slate-600 border-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${styles[availability]}`}
    >
      {availability}
    </span>
  );
}

export function NotificationStatusBadge({
  status,
}: {
  status: NotificationDeliveryStatus;
}) {
  const styles: Record<NotificationDeliveryStatus, string> = {
    "Scheduled (Demo)": "bg-sky-50 text-sky-800 border-sky-200",
    "Due (Demo)": "bg-amber-50 text-amber-800 border-amber-200",
    "Completed (Simulated)": "bg-teal-50 text-teal-800 border-teal-200",
    Cancelled: "bg-slate-100 text-slate-600 border-slate-300",
    "Failed (Simulated)": "bg-rose-50 text-rose-800 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}
