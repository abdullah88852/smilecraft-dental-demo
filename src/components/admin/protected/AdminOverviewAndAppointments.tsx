"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Ban,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  FileDown,
  HelpCircle,
  Loader2,
  PhoneCall,
  Plus,
  QrCode,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import type { AdminDashboardSnapshot, DbAppointment } from "./adminTypes";
import { formatTime24To12Ist } from "@/lib/timezone/ist";
import {
  evaluateSlotAvailability,
  findInitialValidBookingSlot,
  isDentistWorkingOnDate,
  listSlotsForDentistDate,
} from "@/lib/appointments/availability";
import {
  AdminEmptyState,
  AppointmentStatusBadge,
  ConfirmCancelDialog,
  formatHumanIstDate,
  formatShortIstDate,
  PatientQuickContactLinks,
} from "./adminUiHelpers";

export type AppointmentsTabKey = "PENDING" | "OVERDUE" | "TODAY" | "UPCOMING" | "ALL";

function getNextTokenSuggestion(
  appointments: DbAppointment[],
  targetDate: string
): number {
  let maxToken = 0;
  for (const row of appointments) {
    if (
      row.confirmed_date === targetDate &&
      (row.status === "CONFIRMED" || row.status === "COMPLETED") &&
      typeof row.token_number === "number" &&
      row.token_number > maxToken
    ) {
      maxToken = row.token_number;
    }
  }
  return maxToken + 1;
}

function isPendingLike(status: DbAppointment["status"]): boolean {
  return status === "PENDING" || status === "CLARIFICATION_REQUESTED";
}

function isOverduePending(a: DbAppointment, todayIst: string): boolean {
  return isPendingLike(a.status) && a.requested_date < todayIst;
}

interface ConfirmedReceipt {
  documentNumber: string;
  verificationCode: string;
  verificationUrl: string;
}

/**
 * Full-height slide-over (full-screen on mobile) appointment details & confirm panel.
 * Sticky Confirm CTA at bottom, clear summary before confirming, and strict slot guards.
 */
export function AppointmentDetailsDrawer({
  appt,
  data,
  onClose,
  onRefresh,
  onNotify,
}: {
  appt: DbAppointment;
  data: AdminDashboardSnapshot;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const prefersReduced = useReducedMotion();
  const isDentistOnly = data.staff.role === "dentist";
  const waConnected = Boolean(data.whatsappStatus?.connected);
  const canAssignInitial =
    !isDentistOnly &&
    ["PENDING", "CLARIFICATION_REQUESTED", "REJECTED", "CANCELLED"].includes(
      appt.status
    );

  const computedInitial = useMemo(
    () =>
      findInitialValidBookingSlot({
        dentists: data.dentists,
        preferredDentistId: appt.assigned_dentist_id || appt.preferred_dentist_id,
        preferredDateIso: appt.confirmed_date || appt.requested_date,
        preferredTimeStr: appt.confirmed_time_ist ? appt.confirmed_time_ist.slice(0, 5) : null,
        excludeAppointmentId: appt.id,
        schedules: data.schedules,
        exceptions: data.exceptions,
        appointments: data.appointments,
        todayIst: data.todayIst,
      }),
    [
      appt.id,
      appt.assigned_dentist_id,
      appt.preferred_dentist_id,
      appt.confirmed_date,
      appt.requested_date,
      appt.confirmed_time_ist,
      data.dentists,
      data.schedules,
      data.exceptions,
      data.appointments,
      data.todayIst,
    ]
  );

  const [editingSlot, setEditingSlot] = useState(canAssignInitial);
  const [formDentistId, setFormDentistId] = useState(computedInitial.dentistId);
  const [formDate, setFormDate] = useState(computedInitial.dateIso);
  const [formTime, setFormTime] = useState(computedInitial.timeHHMM);
  const [formToken, setFormToken] = useState(
    appt.status === "CONFIRMED" && appt.token_number
      ? String(appt.token_number)
      : ""
  );
  const [formWait, setFormWait] = useState(
    String(appt.estimated_wait_minutes ?? 10)
  );
  const [formNote, setFormNote] = useState(appt.admin_notes || "");
  const [busy, setBusy] = useState(false);
  const [confirmedSlip, setConfirmedSlip] = useState<ConfirmedReceipt | null>(null);
  const [reasonMode, setReasonMode] = useState<"clarify" | "reject" | null>(null);
  const [reasonText, setReasonText] = useState("");
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const [editingDemographics, setEditingDemographics] = useState(false);
  const [demoAge, setDemoAge] = useState(
    appt.patient?.age !== null && appt.patient?.age !== undefined
      ? String(appt.patient.age)
      : ""
  );
  const [demoGender, setDemoGender] = useState(appt.patient?.gender || "");
  const [demoGuardian, setDemoGuardian] = useState(
    appt.patient?.guardian_name || ""
  );
  const [demoGuardianVerified, setDemoGuardianVerified] = useState(
    Boolean(appt.patient?.guardian_verified)
  );

  useEffect(() => {
    setConfirmedSlip(null);
    setReasonMode(null);
    setReasonText("");
    setCancelDialogOpen(false);
    setCancelReason("");
    setEditingDemographics(false);
    setDemoAge(
      appt.patient?.age !== null && appt.patient?.age !== undefined
        ? String(appt.patient.age)
        : ""
    );
    setDemoGender(appt.patient?.gender || "");
    setDemoGuardian(appt.patient?.guardian_name || "");
    setDemoGuardianVerified(Boolean(appt.patient?.guardian_verified));
    setEditingSlot(
      !isDentistOnly &&
        ["PENDING", "CLARIFICATION_REQUESTED", "REJECTED", "CANCELLED"].includes(
          appt.status
        )
    );
    setFormDentistId(computedInitial.dentistId);
    setFormDate(computedInitial.dateIso);
    setFormTime(computedInitial.timeHHMM);
    setFormToken(
      appt.status === "CONFIRMED" && appt.token_number
        ? String(appt.token_number)
        : ""
    );
    setFormWait(String(appt.estimated_wait_minutes ?? 10));
    setFormNote(appt.admin_notes || "");
  }, [appt, computedInitial, isDentistOnly]);

  const selectedDentist = data.dentists.find((d) => d.id === formDentistId);
  const slotOptions = useMemo(() => {
    if (!formDentistId || !formDate) return [];
    return listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId: formDentistId,
      dateIso: formDate,
      excludeAppointmentId: appt.id,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
  }, [
    data.dentists,
    data.schedules,
    data.exceptions,
    data.appointments,
    data.todayIst,
    formDentistId,
    formDate,
    appt.id,
  ]);

  const slotValidity = useMemo(
    () =>
      evaluateSlotAvailability({
        dentist: selectedDentist,
        dentistId: formDentistId,
        dateIso: formDate,
        timeStr: formTime,
        excludeAppointmentId: appt.id,
        schedules: data.schedules,
        exceptions: data.exceptions,
        appointments: data.appointments,
        todayIst: data.todayIst,
      }),
    [
      selectedDentist,
      formDentistId,
      formDate,
      formTime,
      appt.id,
      data.schedules,
      data.exceptions,
      data.appointments,
      data.todayIst,
    ]
  );

  const handleDentistChange = (nextDentistId: string) => {
    setFormDentistId(nextDentistId);
    if (!formDate) return;
    const nextSlots = listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId: nextDentistId,
      dateIso: formDate,
      excludeAppointmentId: appt.id,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
    const firstOpen = nextSlots.find((s) => s.available);
    if (firstOpen) setFormTime(firstOpen.timeHHMM);
  };

  const handleDateChange = (nextDate: string) => {
    setFormDate(nextDate);
    if (!formDentistId) return;
    const nextSlots = listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId: formDentistId,
      dateIso: nextDate,
      excludeAppointmentId: appt.id,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
    const firstOpen = nextSlots.find((s) => s.available);
    if (firstOpen) setFormTime(firstOpen.timeHHMM);
  };

  const suggestedNextToken = formDate
    ? getNextTokenSuggestion(data.appointments, formDate)
    : 1;
  const activeDoc = (appt.confirmation_documents ?? []).find(
    (d) => d.generation_status === "GENERATED"
  );
  const wasAdjustedFromRequest =
    appt.requested_date < data.todayIst ||
    (Boolean(appt.preferred_dentist_id) && appt.preferred_dentist_id !== formDentistId);

  const submitConfirmOrReschedule = async () => {
    if (busy || !slotValidity.ok) return;
    setBusy(true);
    const mode = appt.status === "CONFIRMED" ? "reschedule" : "approve";
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          assignedDentistId: formDentistId,
          confirmedDate: formDate,
          confirmedTime: formTime,
          tokenNumber: formToken.trim() ? Number(formToken) : undefined,
          estimatedWaitMinutes: formWait ? Number(formWait) : 10,
          adminNotes: formNote || undefined,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        onNotify(payload.error || "Unable to confirm appointment.", true);
        return;
      }
      if (payload.confirmationDocument) {
        setConfirmedSlip(payload.confirmationDocument);
      }
      setEditingSlot(false);
      onNotify(
        `${appt.booking_ref} ${mode === "approve" ? "confirmed" : "rescheduled"} (Token #${payload.appointment?.token_number ?? ""}).`
      );
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitConfirmOrReschedule();
  };

  const handleSimpleAction = async (
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const resJson = await res.json();
      if (!res.ok) {
        onNotify(resJson.error || "Action failed.", true);
        return;
      }
      setReasonMode(null);
      setReasonText("");
      setCancelDialogOpen(false);
      setCancelReason("");
      onNotify(successMsg);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDemographics = async () => {
    if (!appt.patient?.id || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/patients/${appt.patient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: demoAge.trim() ? Number(demoAge.trim()) : null,
          gender: demoGender || null,
          guardianName: demoGuardian.trim() || null,
          guardianVerified: demoGuardianVerified,
        }),
      });
      const resJson = await res.json();
      if (!res.ok) {
        onNotify(resJson.error || "Failed to update patient details.", true);
        return;
      }
      setEditingDemographics(false);
      onNotify("Patient age and guardian details updated.");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-navy-950/45 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Appointment details ${appt.booking_ref}`}
    >
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white w-full sm:max-w-lg h-full sm:border-l border-slate-200 shadow-2xl flex flex-col"
      >
        {/* Sticky Drawer Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-navy-900 text-white">
                {appt.booking_ref}
              </span>
              <AppointmentStatusBadge status={appt.status} queueStatus={appt.queue_status} />
              {appt.status !== "PENDING" && appt.token_number ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-600 text-white">
                  Token #{appt.token_number}
                </span>
              ) : null}
            </div>
            <h2 className="text-base font-bold text-navy-900 truncate">
              {appt.patient?.full_name || "Patient"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment panel"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick Call / WhatsApp Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mint-50/70 border border-teal-200/80 px-3.5 py-2.5">
            <div className="text-xs">
              <span className="text-slate-600 block">Patient phone</span>
              <strong className="text-navy-900">{appt.patient?.mobile_e164 || "—"}</strong>
            </div>
            <PatientQuickContactLinks
              mobileE164={appt.patient?.mobile_e164}
              patientName={appt.patient?.full_name}
              bookingRef={appt.booking_ref}
              compact
            />
          </div>

          {/* Booking Request Details */}
          <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 text-xs">
            <p className="text-xs font-semibold text-navy-900">Request details</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500 block">Preferred dentist</span>
                <strong className="text-navy-900">{appt.preferred_dentist_label}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Requested date</span>
                <strong
                  className={
                    isOverduePending(appt, data.todayIst)
                      ? "text-rose-700"
                      : "text-navy-900"
                  }
                >
                  {formatHumanIstDate(appt.requested_date)}
                  {isOverduePending(appt, data.todayIst) ? " (Overdue)" : ""}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Age and gender</span>
                <strong className="text-navy-900">
                  {appt.patient?.age !== null && appt.patient?.age !== undefined
                    ? `${appt.patient.age} yrs`
                    : "Not recorded"}
                  {" · "}
                  {appt.patient?.gender || "Not recorded"}
                </strong>
                {!isDentistOnly && appt.patient?.id && (
                  <button
                    type="button"
                    onClick={() => setEditingDemographics((p) => !p)}
                    className="block mt-1 text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                  >
                    {editingDemographics ? "Close editor" : "Update age / guardian"}
                  </button>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">WhatsApp consent</span>
                <strong className="text-navy-900">
                  {appt.consent_records?.[0]?.whatsapp_updates_consent
                    ? "Updates opted in"
                    : "Not opted in"}
                </strong>
              </div>
              {appt.patient?.email && (
                <div className="col-span-2">
                  <span className="text-slate-500 block">Email</span>
                  <strong className="text-navy-900 break-all">{appt.patient.email}</strong>
                </div>
              )}
            </div>

            {appt.requires_reception_verification && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 font-medium">
                Minor patient (&lt;18): confirm guardian ({appt.patient?.guardian_name || "Guardian"}) before approval.
              </div>
            )}

            {editingDemographics && !isDentistOnly && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-navy-900 mb-1">Age (years)</label>
                    <input
                      type="number"
                      min={1}
                      max={115}
                      value={demoAge}
                      onChange={(e) => setDemoAge(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-navy-900 mb-1">Gender</label>
                    <select
                      value={demoGender}
                      onChange={(e) => setDemoGender(e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900 bg-white"
                    >
                      <option value="">Not recorded</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
                {demoAge.trim() !== "" && Number(demoAge) < 18 && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={demoGuardian}
                      onChange={(e) => setDemoGuardian(e.target.value)}
                      placeholder="Parent or guardian full name *"
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900"
                    />
                    <label className="flex items-center gap-2 text-xs text-navy-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={demoGuardianVerified}
                        onChange={(e) => setDemoGuardianVerified(e.target.checked)}
                      />
                      <span>Guardian verified at reception</span>
                    </label>
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingDemographics(false)}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDemographics}
                    className="min-h-[36px] px-3.5 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save patient details
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Confirmed Appointment Summary & PDF/QR Controls */}
          {appt.status === "CONFIRMED" && !editingSlot && (
            <section className="rounded-xl border border-teal-200 bg-mint-50/50 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-teal-900 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-teal-700" />
                  <span>Confirmed slot</span>
                </div>
                {activeDoc && (
                  <span className="font-mono text-[11px] font-semibold text-teal-800">
                    {confirmedSlip?.documentNumber || activeDoc.document_number}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 bg-white rounded-xl border border-slate-200 p-3">
                <div>
                  <span className="text-slate-500 block">Assigned dentist</span>
                  <strong className="text-navy-900">
                    {appt.assigned_dentist?.full_name || "Assigned"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Daily token</span>
                  <strong className="text-teal-700 text-sm">
                    Token #{appt.token_number}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Confirmed date</span>
                  <strong className="text-navy-900">
                    {formatHumanIstDate(appt.confirmed_date)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Confirmed time</span>
                  <strong className="text-navy-900">
                    {formatTime24To12Ist(appt.confirmed_time_ist)} IST
                  </strong>
                </div>
              </div>

              {!waConnected && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-950">
                  <PhoneCall className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">WhatsApp Cloud API not connected</p>
                    <p className="mt-0.5 leading-relaxed">
                      Use the Call or WhatsApp buttons above to share the confirmed slot and Token #{appt.token_number} directly with the patient.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/admin/appointments/${appt.id}/slip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150"
                >
                  <FileDown className="w-3.5 h-3.5 text-teal-300" />
                  <span>Confirmation slip PDF</span>
                </a>
                {confirmedSlip?.verificationUrl && (
                  <Link
                    href={confirmedSlip.verificationUrl}
                    target="_blank"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-xs font-medium hover:bg-slate-50"
                  >
                    <QrCode className="w-3.5 h-3.5 text-teal-700" />
                    <span>Verify QR ({confirmedSlip.verificationCode})</span>
                  </Link>
                )}
                {!isDentistOnly && (
                  <button
                    type="button"
                    onClick={() => setEditingSlot(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-xs font-semibold hover:bg-mint-50 cursor-pointer transition-colors duration-150"
                  >
                    <Clock className="w-3.5 h-3.5 text-teal-700" />
                    <span>Reschedule</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Confirm / Reschedule Form */}
          {editingSlot && !isDentistOnly && (
            <form
              id="confirm-slot-form"
              onSubmit={handleConfirmFormSubmit}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-teal-800">
                  {appt.status === "CONFIRMED"
                    ? "Reschedule visit and issue new slip"
                    : "Assign dentist, slot, and daily token"}
                </p>
                {appt.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => setEditingSlot(false)}
                    className="text-xs font-medium text-slate-600 hover:text-navy-900 cursor-pointer"
                  >
                    Keep current slot
                  </button>
                )}
              </div>

              {wasAdjustedFromRequest && (
                <div className="rounded-lg bg-mint-50 border border-teal-200 px-3 py-2 text-xs text-teal-900">
                  Auto-selected the next valid open slot because the requested date or dentist is unavailable now.
                </div>
              )}

              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Assigned dentist *
                </label>
                <select
                  value={formDentistId}
                  onChange={(e) => handleDentistChange(e.target.value)}
                  required
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 bg-white"
                >
                  {data.dentists.map((d) => {
                    const dayStatus = formDate
                      ? isDentistWorkingOnDate({
                          dentist: d,
                          dateIso: formDate,
                          schedules: data.schedules,
                          exceptions: data.exceptions,
                          todayIst: data.todayIst,
                        })
                      : { available: d.is_active };
                    return (
                      <option key={d.id} value={d.id} disabled={!d.is_active}>
                        {d.full_name} ({d.specialisation})
                        {!d.is_active
                          ? " — Inactive"
                          : !dayStatus.available && dayStatus.reason
                            ? ` — ${dayStatus.reason}`
                            : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Confirmed date (IST) *
                  </label>
                  <input
                    type="date"
                    required
                    min={data.todayIst}
                    value={formDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Confirmed time (IST) *
                  </label>
                  <input
                    type="time"
                    required
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
              </div>

              {/* Open time slot pills */}
              {slotOptions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-600">
                    Open slots on {formatShortIstDate(formDate)}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {slotOptions.map((slot) => (
                      <button
                        key={slot.timeHHMM}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason || "Open"}
                        onClick={() => setFormTime(slot.timeHHMM)}
                        className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors duration-150 ${
                          !slot.available
                            ? "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"
                            : formTime === slot.timeHHMM
                              ? "bg-teal-600 border-teal-600 text-white cursor-pointer"
                              : "bg-mint-50/70 border-teal-200 text-navy-900 hover:bg-mint-100 cursor-pointer"
                        }`}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!slotValidity.ok && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 flex items-start gap-2 text-xs text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{slotValidity.reason}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Daily token #
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder={`Auto (Next #${suggestedNextToken})`}
                    value={formToken}
                    onChange={(e) => setFormToken(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Estimated wait (mins)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={formWait}
                    onChange={(e) => setFormWait(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Reception note (optional)
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Front desk note"
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                />
              </div>

              {/* Summary before confirming */}
              <div className="rounded-xl border border-teal-200 bg-mint-50/70 p-3.5 space-y-1.5">
                <p className="text-xs font-semibold text-teal-900">
                  Summary before confirming
                </p>
                <div className="grid grid-cols-2 gap-y-1 gap-x-3 text-xs text-navy-900">
                  <span className="text-slate-600">Patient:</span>
                  <strong className="truncate">{appt.patient?.full_name || "Patient"}</strong>
                  <span className="text-slate-600">Dentist:</span>
                  <strong className="truncate">{selectedDentist?.full_name || "—"}</strong>
                  <span className="text-slate-600">Date &amp; time:</span>
                  <strong>
                    {formDate ? formatShortIstDate(formDate) : "—"}
                    {formTime ? ` · ${formatTime24To12Ist(formTime)} IST` : ""}
                  </strong>
                  <span className="text-slate-600">Token &amp; fee:</span>
                  <strong>
                    {formToken.trim() ? `#${formToken}` : `Auto (#${suggestedNextToken})`} · Pay at clinic
                  </strong>
                </div>
              </div>
            </form>
          )}

          {/* Status & Queue Actions */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
            <p className="text-xs font-semibold text-navy-900">
              Queue and status actions
            </p>
            <div className="flex flex-wrap gap-2">
              {appt.status === "CONFIRMED" && (
                <>
                  {appt.queue_status !== "ARRIVED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleSimpleAction(
                          { action: "queue_update", queueStatus: "ARRIVED" },
                          `${appt.booking_ref} marked as Arrived.`
                        )
                      }
                      className="min-h-[40px] px-3.5 rounded-xl bg-mint-100 border border-teal-200 text-teal-900 font-semibold hover:bg-mint-200 transition-colors duration-150 cursor-pointer"
                    >
                      Mark as Arrived
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleSimpleAction(
                        { action: "complete" },
                        `${appt.booking_ref} marked as Completed.`
                      )
                    }
                    className="min-h-[40px] px-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-semibold hover:bg-sky-100 transition-colors duration-150 cursor-pointer"
                  >
                    Mark as Completed
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleSimpleAction(
                        { action: "no_show" },
                        `${appt.booking_ref} marked as No-show.`
                      )
                    }
                    className="min-h-[40px] px-3.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-900 font-semibold hover:bg-orange-100 transition-colors duration-150 cursor-pointer"
                  >
                    No-show
                  </button>
                </>
              )}

              {!isDentistOnly && appt.status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => {
                    setReasonMode("clarify");
                    setReasonText("");
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-900 font-medium cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Request clarification</span>
                </button>
              )}

              {!isDentistOnly &&
                ["PENDING", "CLARIFICATION_REQUESTED"].includes(appt.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      setReasonMode("reject");
                      setReasonText("");
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-medium cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}

              {!isDentistOnly &&
                ["PENDING", "CLARIFICATION_REQUESTED", "CONFIRMED"].includes(appt.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelReason("");
                      setCancelDialogOpen(true);
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium hover:bg-rose-50 hover:border-rose-200 hover:text-rose-800 transition-colors duration-150 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancel appointment</span>
                  </button>
                )}

              {appt.status === "COMPLETED" && (
                <a
                  href={`/api/admin/appointments/${appt.id}/slip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 text-navy-900 font-semibold hover:bg-slate-50"
                >
                  <FileDown className="w-3.5 h-3.5 text-teal-700" />
                  <span>Download PDF slip</span>
                </a>
              )}
            </div>

            {reasonMode && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <label className="block font-medium text-navy-900">
                  {reasonMode === "clarify" ? "Clarification note *" : "Rejection reason *"}
                </label>
                <textarea
                  rows={2}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  placeholder="Enter note (minimum 3 characters)..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReasonMode(null)}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={busy || reasonText.trim().length < 3}
                    onClick={() =>
                      handleSimpleAction(
                        reasonMode === "clarify"
                          ? { action: "clarify", note: reasonText.trim() }
                          : { action: "reject", reason: reasonText.trim() },
                        `${appt.booking_ref} updated.`
                      )
                    }
                    className="min-h-[38px] px-4 rounded-lg bg-navy-900 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? "Saving..." : "Save update"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Confirm Bar */}
        {editingSlot && !isDentistOnly && (
          <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 py-3.5 shrink-0 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              form="confirm-slot-form"
              disabled={busy || !slotValidity.ok}
              className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 transition-colors duration-150 cursor-pointer"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Confirming...</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="w-4 h-4 text-teal-300" />
                  <span>
                    {appt.status === "CONFIRMED"
                      ? "Save reschedule and issue new slip"
                      : "Confirm appointment and assign token"}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
        <ConfirmCancelDialog
          open={cancelDialogOpen}
          title={`Cancel ${appt.booking_ref}?`}
          description={`This marks ${appt.patient?.full_name || "this patient"}'s appointment as cancelled and revokes any active confirmation slip or QR token.`}
          reason={cancelReason}
          onReasonChange={setCancelReason}
          busy={busy}
          onClose={() => setCancelDialogOpen(false)}
          onConfirm={() =>
            handleSimpleAction(
              { action: "cancel", reason: cancelReason.trim() },
              `${appt.booking_ref} cancelled.`
            )
          }
          confirmLabel="Cancel appointment"
        />
      </motion.div>
    </motion.div>
  );
}

export function AdminOverviewModule({
  data,
  onRefresh,
  onNotify,
  onOpenWalkIn,
  onJumpToAppointments,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  onOpenWalkIn?: () => void;
  onJumpToAppointments: (tabKey?: AppointmentsTabKey, statusFilter?: string) => void;
}) {
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);
  const [quickBusyId, setQuickBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<DbAppointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const prefersReduced = useReducedMotion();
  const isDentistOnly = data.staff.role === "dentist";

  const selectedAppt =
    data.appointments.find((a) => a.id === selectedApptId) ?? null;

  // 1. Needs action now: Overdue pending first, then pending/clarification sorted by requested_date
  const needsActionList = [...data.appointments]
    .filter((a) => isPendingLike(a.status))
    .sort((a, b) => a.requested_date.localeCompare(b.requested_date));

  const overdueCount = needsActionList.filter((a) =>
    isOverduePending(a, data.todayIst)
  ).length;

  // 2. Today's timeline: sorted chronologically by time IST, then token
  const todaysTimeline = [...data.appointments]
    .filter(
      (a) =>
        (a.confirmed_date === data.todayIst ||
          (!a.confirmed_date && a.requested_date === data.todayIst)) &&
        a.status !== "CANCELLED" &&
        a.status !== "REJECTED"
    )
    .sort((a, b) => {
      const ta = a.confirmed_time_ist || "99:99";
      const tb = b.confirmed_time_ist || "99:99";
      if (ta !== tb) return ta.localeCompare(tb);
      return (a.token_number ?? 999) - (b.token_number ?? 999);
    });

  const runQuickAction = async (
    apptId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    if (quickBusyId) return;
    setQuickBusyId(apptId);
    try {
      const res = await fetch(`/api/admin/appointments/${apptId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Unable to update appointment.", true);
        return;
      }
      setCancelTarget(null);
      setCancelReason("");
      onNotify(successMsg);
      await onRefresh();
    } finally {
      setQuickBusyId(null);
    }
  };

  // 3. Four small clickable counts (placed below Today's timeline per spec)
  const smallCounts: Array<{
    label: string;
    value: number;
    tab: AppointmentsTabKey;
    status: string;
    tone: string;
  }> = [
    {
      label: "Needs action",
      value: data.stats.pending,
      tab: "PENDING",
      status: "ALL",
      tone: "border-l-amber-500",
    },
    {
      label: "Overdue requests",
      value: overdueCount,
      tab: "OVERDUE",
      status: "ALL",
      tone: "border-l-rose-500",
    },
    {
      label: "Today's visits",
      value: data.stats.today,
      tab: "TODAY",
      status: "ALL",
      tone: "border-l-navy-900",
    },
    {
      label: "Arrived today",
      value: data.stats.arrivedToday,
      tab: "TODAY",
      status: "CONFIRMED",
      tone: "border-l-teal-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Calm Welcome Strip */}
      <div className="rounded-2xl bg-white border border-slate-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-navy-900">
            Good day, {data.staff.fullName}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {formatHumanIstDate(data.todayIst)} (IST) · Daily clinic reception summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!data.whatsappStatus?.connected && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-mint-50 border border-teal-200 text-xs font-medium text-teal-900">
              Manual call / WhatsApp links active
            </span>
          )}
          {onOpenWalkIn && (
            <button
              type="button"
              onClick={onOpenWalkIn}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New walk-in appointment</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: Needs action now */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-mint-50/40">
          <div>
            <h3 className="text-sm font-bold text-navy-900">
              Needs action now ({needsActionList.length})
            </h3>
            <p className="text-xs text-slate-600">
              Pending and clarification requests awaiting dentist and time assignment
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToAppointments(overdueCount > 0 ? "OVERDUE" : "PENDING", "ALL")}
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer shrink-0"
          >
            View queue
          </button>
        </div>

        {needsActionList.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={<CheckCircle2 className="w-5 h-5" />}
              title="All requests reviewed"
              description="No pending or overdue patient requests waiting right now."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {needsActionList.slice(0, 6).map((a, idx) => {
              const overdue = isOverduePending(a, data.todayIst);
              return (
                <motion.div
                  key={a.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.12) }}
                  className="px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors duration-150"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
                        {a.booking_ref}
                      </span>
                      <span className="text-sm font-semibold text-navy-900">
                        {a.patient?.full_name || "Patient"}
                      </span>
                      <AppointmentStatusBadge status={a.status} />
                      {overdue && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                          Overdue
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {a.preferred_dentist_label} · Requested {formatHumanIstDate(a.requested_date)} ·{" "}
                      {a.patient?.mobile_e164}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <PatientQuickContactLinks
                      mobileE164={a.patient?.mobile_e164}
                      patientName={a.patient?.full_name}
                      bookingRef={a.booking_ref}
                      compact
                    />
                    {!isDentistOnly && (
                      <button
                        type="button"
                        onClick={() => setSelectedApptId(a.id)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-teal-300" />
                        <span>Confirm</span>
                      </button>
                    )}
                    {!isDentistOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelReason("");
                          setCancelTarget(a);
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors duration-150 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Today's timeline */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-navy-900">
              Today&apos;s timeline ({todaysTimeline.length})
            </h3>
            <p className="text-xs text-slate-500">{formatHumanIstDate(data.todayIst)} (IST)</p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToAppointments("TODAY", "ALL")}
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            All today
          </button>
        </div>

        {todaysTimeline.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={<Clock className="w-5 h-5" />}
              title="No appointments on today's timeline yet"
              description="Confirmed requests or walk-in visits for today will appear here in chronological order."
              action={
                onOpenWalkIn ? (
                  <button
                    type="button"
                    onClick={onOpenWalkIn}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New walk-in appointment</span>
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todaysTimeline.map((a) => (
              <div
                key={a.id}
                className="px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors duration-150"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-20 shrink-0 text-left">
                    <p className="text-xs font-semibold text-navy-900">
                      {a.confirmed_time_ist
                        ? formatTime24To12Ist(a.confirmed_time_ist)
                        : "Unassigned"}
                    </p>
                    {a.token_number && a.status !== "PENDING" ? (
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-mint-100 text-teal-900 text-[11px] font-semibold">
                        Token #{a.token_number}
                      </span>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-navy-900 truncate">
                        {a.patient?.full_name || "Patient"}
                      </p>
                      <AppointmentStatusBadge status={a.status} queueStatus={a.queue_status} />
                    </div>
                    <p className="text-xs text-slate-600 truncate">
                      {a.assigned_dentist?.full_name || a.preferred_dentist_label} · {a.booking_ref}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <PatientQuickContactLinks
                    mobileE164={a.patient?.mobile_e164}
                    patientName={a.patient?.full_name}
                    bookingRef={a.booking_ref}
                    compact
                  />
                  {a.status === "CONFIRMED" && a.queue_status !== "ARRIVED" && (
                    <button
                      type="button"
                      disabled={quickBusyId === a.id}
                      onClick={() =>
                        runQuickAction(
                          a.id,
                          { action: "queue_update", queueStatus: "ARRIVED" },
                          `${a.booking_ref} marked as Arrived.`
                        )
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-mint-100 border border-teal-200 text-xs font-semibold text-teal-900 hover:bg-mint-200 cursor-pointer"
                    >
                      Arrived
                    </button>
                  )}
                  {a.status === "CONFIRMED" && (
                    <button
                      type="button"
                      disabled={quickBusyId === a.id}
                      onClick={() =>
                        runQuickAction(
                          a.id,
                          { action: "complete" },
                          `${a.booking_ref} marked as Completed.`
                        )
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                    >
                      Completed
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedApptId(a.id)}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-navy-900 hover:bg-slate-50 cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: Four small clickable counts */}
      <section aria-label="Quick clinic counts" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {smallCounts.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onJumpToAppointments(card.tab, card.status)}
            className={`text-left rounded-xl bg-white border border-slate-200 border-l-4 ${card.tone} px-4 py-3 hover:border-teal-400 transition-colors duration-150 cursor-pointer`}
          >
            <p className="text-xs font-medium text-slate-600">{card.label}</p>
            <p className="text-xl font-bold text-navy-900 mt-0.5">{card.value}</p>
          </button>
        ))}
      </section>

      <AnimatePresence>
        {selectedAppt && (
          <AppointmentDetailsDrawer
            key={selectedAppt.id}
            appt={selectedAppt}
            data={data}
            onClose={() => setSelectedApptId(null)}
            onRefresh={onRefresh}
            onNotify={onNotify}
          />
        )}
      </AnimatePresence>

      <ConfirmCancelDialog
        open={Boolean(cancelTarget)}
        title={`Cancel ${cancelTarget?.booking_ref || "appointment"}?`}
        description={`Confirm cancelling ${cancelTarget?.patient?.full_name || "this patient"}'s request.`}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        busy={Boolean(quickBusyId)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          void runQuickAction(
            cancelTarget.id,
            { action: "cancel", reason: cancelReason.trim() },
            `${cancelTarget.booking_ref} cancelled.`
          );
        }}
        confirmLabel="Cancel appointment"
      />
    </div>
  );
}

export function AdminAppointmentsModule({
  data,
  initialTab = "PENDING",
  initialStatusFilter = "ALL",
  onRefresh,
  onNotify,
  onOpenWalkIn,
}: {
  data: AdminDashboardSnapshot;
  initialTab?: AppointmentsTabKey;
  initialStatusFilter?: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  onOpenWalkIn?: () => void;
}) {
  const [tab, setTab] = useState<AppointmentsTabKey>(initialTab);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [dentistFilter, setDentistFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);
  const [quickBusyId, setQuickBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<DbAppointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const prefersReduced = useReducedMotion();
  const isDentistOnly = data.staff.role === "dentist";

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const selectedAppt =
    data.appointments.find((a) => a.id === selectedApptId) ?? null;

  const overdueList = data.appointments.filter((a) =>
    isOverduePending(a, data.todayIst)
  );

  const matchesTab = (a: DbAppointment) => {
    if (tab === "PENDING") {
      return isPendingLike(a.status) && a.requested_date >= data.todayIst;
    }
    if (tab === "OVERDUE") {
      return isOverduePending(a, data.todayIst);
    }
    if (tab === "TODAY") {
      return (
        (a.confirmed_date === data.todayIst ||
          (!a.confirmed_date && a.requested_date === data.todayIst)) &&
        a.status !== "CANCELLED" &&
        a.status !== "REJECTED"
      );
    }
    if (tab === "UPCOMING") {
      const target = a.confirmed_date || a.requested_date;
      return (
        target > data.todayIst &&
        a.status !== "CANCELLED" &&
        a.status !== "REJECTED" &&
        a.status !== "COMPLETED"
      );
    }
    return true;
  };

  const filtered = data.appointments.filter((a) => {
    if (!matchesTab(a)) return false;
    if (statusFilter !== "ALL" && a.status !== statusFilter) {
      return false;
    }
    if (dentistFilter !== "ALL") {
      const docMatch =
        a.assigned_dentist_id === dentistFilter ||
        a.preferred_dentist_id === dentistFilter;
      if (!docMatch) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${a.booking_ref} ${a.patient?.full_name || ""} ${
        a.patient?.mobile_e164 || ""
      }`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const nonOverduePendingCount = data.appointments.filter(
    (a) => isPendingLike(a.status) && a.requested_date >= data.todayIst
  ).length;

  const tabs: Array<{ key: AppointmentsTabKey; label: string }> = [
    { key: "PENDING", label: `Pending (${nonOverduePendingCount})` },
    { key: "OVERDUE", label: `Overdue (${overdueList.length})` },
    { key: "TODAY", label: `Today (${data.stats.today})` },
    { key: "UPCOMING", label: "Upcoming" },
    { key: "ALL", label: `All (${data.stats.total})` },
  ];

  const runQuickAction = async (
    apptId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    if (quickBusyId) return;
    setQuickBusyId(apptId);
    try {
      const res = await fetch(`/api/admin/appointments/${apptId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Failed to update appointment.", true);
        return;
      }
      setCancelTarget(null);
      setCancelReason("");
      onNotify(successMsg);
      await onRefresh();
    } finally {
      setQuickBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tabs, Filters, Search & Walk-in */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  if (item.key !== "ALL") setStatusFilter("ALL");
                }}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors duration-150 cursor-pointer border ${
                  tab === item.key
                    ? "bg-navy-900 text-white border-navy-900"
                    : item.key === "OVERDUE" && overdueList.length > 0
                      ? "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-mint-50 hover:text-navy-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {onOpenWalkIn && (
            <button
              type="button"
              onClick={onOpenWalkIn}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New walk-in appointment</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, +91, booking ref..."
              className="w-full min-h-[40px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-navy-900 focus:outline-none focus:border-teal-700"
            />
          </div>

          <select
            value={dentistFilter}
            onChange={(e) => setDentistFilter(e.target.value)}
            aria-label="Filter appointments by dentist"
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 bg-white"
          >
            <option value="ALL">All dentists</option>
            {data.dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter appointments by status"
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 bg-white"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CLARIFICATION_REQUESTED">Clarification needed</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
            <option value="NO_SHOW">No-show</option>
          </select>
        </div>
      </div>

      {/* Appointments Table (Desktop) & Cards (Mobile) */}
      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={<CalendarCheck className="w-5 h-5" />}
          title="No appointments in this view"
          description={
            tab === "OVERDUE"
              ? "There are no overdue pending requests."
              : "Try switching tabs or clearing your search and dentist filters."
          }
        />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Dentist</th>
                  <th className="py-3 px-4 font-semibold">Date &amp; time</th>
                  <th className="py-3 px-4 font-semibold">Token</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((appt) => {
                  const overdue = isOverduePending(appt, data.todayIst);
                  return (
                    <tr
                      key={appt.id}
                      className="hover:bg-slate-50/70 transition-colors duration-150"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-navy-900 whitespace-nowrap">
                        {appt.booking_ref}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-navy-900">
                          {appt.patient?.full_name || "Patient"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {appt.patient?.mobile_e164}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {appt.assigned_dentist?.full_name || (
                          <span className="text-slate-500">
                            Pref: {appt.preferred_dentist_label}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {appt.confirmed_date ? (
                          <div>
                            <span className="font-medium text-navy-900 block">
                              {formatShortIstDate(appt.confirmed_date)}
                            </span>
                            <span className="text-[11px] text-teal-700 font-medium">
                              {formatTime24To12Ist(appt.confirmed_time_ist)} IST
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span
                              className={`block font-medium ${
                                overdue ? "text-rose-700" : "text-slate-700"
                              }`}
                            >
                              Req: {formatShortIstDate(appt.requested_date)}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {overdue ? "Overdue request" : "Time unassigned"}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {appt.status !== "PENDING" && appt.token_number ? (
                          <span className="px-2 py-0.5 rounded-md bg-mint-100 border border-teal-200 text-teal-900 font-semibold">
                            #{appt.token_number}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <AppointmentStatusBadge
                          status={appt.status}
                          queueStatus={appt.queue_status}
                        />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <PatientQuickContactLinks
                            mobileE164={appt.patient?.mobile_e164}
                            patientName={appt.patient?.full_name}
                            bookingRef={appt.booking_ref}
                            compact
                          />
                          {appt.status === "CONFIRMED" && appt.queue_status !== "ARRIVED" && (
                            <button
                              type="button"
                              disabled={quickBusyId === appt.id}
                              onClick={() =>
                                runQuickAction(
                                  appt.id,
                                  { action: "queue_update", queueStatus: "ARRIVED" },
                                  `${appt.booking_ref} marked as Arrived.`
                                )
                              }
                              className="min-h-[36px] px-2.5 rounded-lg bg-mint-100 border border-teal-200 text-teal-900 font-semibold hover:bg-mint-200 cursor-pointer"
                            >
                              Arrived
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedApptId(appt.id)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg bg-navy-900 text-white font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                            <span>
                              {isPendingLike(appt.status) && !isDentistOnly
                                ? "Confirm"
                                : "Details"}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map((appt) => {
              const overdue = isOverduePending(appt, data.todayIst);
              return (
                <motion.div
                  key={appt.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      {appt.booking_ref}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {appt.status !== "PENDING" && appt.token_number ? (
                        <span className="px-2 py-0.5 rounded bg-mint-100 text-teal-900 text-[11px] font-semibold">
                          #{appt.token_number}
                        </span>
                      ) : null}
                      {overdue && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-medium">
                          Overdue
                        </span>
                      )}
                      <AppointmentStatusBadge
                        status={appt.status}
                        queueStatus={appt.queue_status}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-navy-900">
                      {appt.patient?.full_name || "Patient"}
                    </p>
                    <p className="text-xs text-slate-600">
                      {appt.assigned_dentist?.full_name || appt.preferred_dentist_label} ·{" "}
                      {appt.confirmed_date
                        ? `${formatShortIstDate(appt.confirmed_date)}, ${formatTime24To12Ist(appt.confirmed_time_ist)}`
                        : `Req: ${formatShortIstDate(appt.requested_date)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <PatientQuickContactLinks
                      mobileE164={appt.patient?.mobile_e164}
                      patientName={appt.patient?.full_name}
                      bookingRef={appt.booking_ref}
                      compact
                    />
                    {!isDentistOnly &&
                      ["PENDING", "CLARIFICATION_REQUESTED", "CONFIRMED"].includes(appt.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelReason("");
                            setCancelTarget(appt);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => setSelectedApptId(appt.id)}
                      className="min-h-[36px] flex-1 px-3 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                    >
                      {isPendingLike(appt.status) && !isDentistOnly
                        ? "Confirm slot"
                        : "Open details"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedAppt && (
          <AppointmentDetailsDrawer
            key={selectedAppt.id}
            appt={selectedAppt}
            data={data}
            onClose={() => setSelectedApptId(null)}
            onRefresh={onRefresh}
            onNotify={onNotify}
          />
        )}
      </AnimatePresence>

      <ConfirmCancelDialog
        open={Boolean(cancelTarget)}
        title={`Cancel ${cancelTarget?.booking_ref || "appointment"}?`}
        description={`Confirm cancelling ${cancelTarget?.patient?.full_name || "this patient"}'s appointment and revoking any confirmation slip.`}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        busy={Boolean(quickBusyId)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          void runQuickAction(
            cancelTarget.id,
            { action: "cancel", reason: cancelReason.trim() },
            `${cancelTarget.booking_ref} cancelled.`
          );
        }}
        confirmLabel="Cancel appointment"
      />
    </div>
  );
}
