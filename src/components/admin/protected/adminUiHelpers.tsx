"use client";

import type { ReactNode } from "react";
import { AlertTriangle, MessageCircle, PhoneCall } from "lucide-react";
import type { DbAppointment } from "./adminTypes";

export const APPOINTMENT_STATUS_META: Record<
  DbAppointment["status"],
  { label: string; dot: string; badge: string }
> = {
  PENDING: {
    label: "Pending",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-900 border-amber-200",
  },
  CLARIFICATION_REQUESTED: {
    label: "Clarification needed",
    dot: "bg-violet-500",
    badge: "bg-violet-50 text-violet-900 border-violet-200",
  },
  CONFIRMED: {
    label: "Confirmed",
    dot: "bg-teal-600",
    badge: "bg-mint-100 text-teal-900 border-teal-200",
  },
  COMPLETED: {
    label: "Completed",
    dot: "bg-sky-600",
    badge: "bg-sky-50 text-sky-900 border-sky-200",
  },
  CANCELLED: {
    label: "Cancelled",
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  },
  REJECTED: {
    label: "Rejected",
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-800 border-rose-200",
  },
  NO_SHOW: {
    label: "No-show",
    dot: "bg-orange-500",
    badge: "bg-orange-50 text-orange-900 border-orange-200",
  },
};

export const QUEUE_STATUS_META: Record<
  DbAppointment["queue_status"],
  { label: string; dot: string; badge: string }
> = {
  NOT_CHECKED_IN: {
    label: "Not checked in",
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  },
  WAITING: {
    label: "Waiting",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-900 border-amber-200",
  },
  ARRIVED: {
    label: "Arrived",
    dot: "bg-teal-600",
    badge: "bg-mint-100 text-teal-900 border-teal-200",
  },
  IN_CONSULTATION: {
    label: "In consultation",
    dot: "bg-navy-900",
    badge: "bg-navy-900 text-white border-navy-900",
  },
  COMPLETED: {
    label: "Completed",
    dot: "bg-sky-600",
    badge: "bg-sky-50 text-sky-900 border-sky-200",
  },
  SKIPPED: {
    label: "Skipped",
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function AppointmentStatusBadge({
  status,
  queueStatus,
}: {
  status: DbAppointment["status"];
  queueStatus?: DbAppointment["queue_status"];
}) {
  const showQueue =
    status === "CONFIRMED" &&
    queueStatus &&
    (queueStatus === "ARRIVED" || queueStatus === "IN_CONSULTATION");
  const meta = showQueue
    ? QUEUE_STATUS_META[queueStatus]
    : APPOINTMENT_STATUS_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${meta.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function formatHumanIstDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatShortIstDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function buildTelHref(mobileE164: string | null | undefined): string | null {
  if (!mobileE164) return null;
  const cleaned = mobileE164.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : null;
}

export function buildWhatsAppStaffHref(
  mobileE164: string | null | undefined,
  messageText?: string
): string | null {
  if (!mobileE164) return null;
  const digits = mobileE164.replace(/\D/g, "");
  if (!digits) return null;
  const query = messageText ? `?text=${encodeURIComponent(messageText)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function PatientQuickContactLinks({
  mobileE164,
  patientName,
  bookingRef,
  compact = false,
}: {
  mobileE164: string | null | undefined;
  patientName?: string | null;
  bookingRef?: string;
  compact?: boolean;
}) {
  const telHref = buildTelHref(mobileE164);
  const waHref = buildWhatsAppStaffHref(
    mobileE164,
    `Hello${patientName ? ` ${patientName}` : ""}, this is SmileCraft Dental Studio regarding your appointment${bookingRef ? ` (${bookingRef})` : ""}.`
  );

  if (!telHref && !waHref) return null;

  return (
    <div className="inline-flex items-center gap-1.5">
      {telHref && (
        <a
          href={telHref}
          aria-label={`Call ${patientName || "patient"}`}
          title={`Call ${mobileE164}`}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-navy-900 hover:bg-mint-50 hover:border-teal-300 transition-colors duration-150 ${
            compact ? "min-h-[36px] px-2.5 text-xs font-medium" : "min-h-[40px] px-3 text-xs font-medium"
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
          <span>Call</span>
        </a>
      )}
      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Message ${patientName || "patient"} on WhatsApp`}
          title={`WhatsApp ${mobileE164}`}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-mint-50 text-teal-900 hover:bg-mint-100 transition-colors duration-150 ${
            compact ? "min-h-[36px] px-2.5 text-xs font-medium" : "min-h-[40px] px-3 text-xs font-medium"
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      )}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center space-y-2.5">
      <div className="w-10 h-10 rounded-full bg-mint-50 text-teal-700 flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1 max-w-sm mx-auto">
        <p className="text-sm font-semibold text-navy-900">{title}</p>
        <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function ConfirmCancelDialog({
  open,
  title,
  description,
  reason,
  onReasonChange,
  busy,
  onClose,
  onConfirm,
  confirmLabel = "Confirm cancel",
}: {
  open: boolean;
  title: string;
  description: string;
  reason?: string;
  onReasonChange?: (val: string) => void;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  if (!open) return null;

  const requiresReason = onReasonChange !== undefined;
  const disabled = Boolean(busy) || (requiresReason && (reason?.trim().length ?? 0) < 3);

  return (
    <div
      className="fixed inset-0 z-[70] bg-navy-950/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-semibold text-navy-900">{title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
          </div>
        </div>

        {requiresReason && (
          <div>
            <label className="block text-xs font-medium text-navy-900 mb-1">
              Reason *
            </label>
            <textarea
              rows={2}
              value={reason ?? ""}
              onChange={(e) => onReasonChange?.(e.target.value)}
              placeholder="Enter brief note (minimum 3 characters)..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:outline-none focus:border-teal-700"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy-900 hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
          >
            Keep record
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onConfirm}
            className="min-h-[40px] px-4 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-50 transition-colors duration-150 cursor-pointer"
          >
            {busy ? "Cancelling..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
