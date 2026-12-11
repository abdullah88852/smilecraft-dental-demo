"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  FileDown,
  HelpCircle,
  PhoneCall,
  QrCode,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import type {
  AdminDashboardSnapshot,
  DbAppointment,
} from "./adminTypes";
import { formatTime24To12Ist } from "@/lib/timezone/ist";

export type AppointmentsTabKey = "PENDING" | "TODAY" | "UPCOMING" | "ALL";

const STATUS_BADGE: Record<DbAppointment["status"], string> = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  CLARIFICATION_REQUESTED: "bg-violet-50 text-violet-800 border-violet-200",
  CONFIRMED: "bg-teal-50 text-teal-800 border-teal-200",
  COMPLETED: "bg-sky-50 text-sky-800 border-sky-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  NO_SHOW: "bg-orange-50 text-orange-800 border-orange-200",
};

const QUICK_TIMES = ["09:30", "10:30", "11:30", "12:30", "16:00", "17:30"];

function formatHumanIstDate(isoDate: string): string {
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

interface ConfirmedReceipt {
  documentNumber: string;
  verificationCode: string;
  verificationUrl: string;
}

/**
 * Clean slide-over appointment detail & receptionist confirmation drawer.
 */
function AppointmentDetailsDrawer({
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
  const isDentistOnly = data.staff.role === "dentist";
  const waConnected = Boolean(data.whatsappStatus?.connected);
  const canAssignInitial =
    !isDentistOnly &&
    ["PENDING", "CLARIFICATION_REQUESTED", "REJECTED", "CANCELLED"].includes(
      appt.status
    );

  const [editingSlot, setEditingSlot] = useState(canAssignInitial);
  const [formDentistId, setFormDentistId] = useState(
    appt.assigned_dentist_id ||
      appt.preferred_dentist_id ||
      data.dentists[0]?.id ||
      "dentist-1"
  );
  const [formDate, setFormDate] = useState(
    appt.confirmed_date || appt.requested_date
  );
  const [formTime, setFormTime] = useState(
    appt.confirmed_time_ist ? appt.confirmed_time_ist.slice(0, 5) : "10:30"
  );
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
  const [confirmedSlip, setConfirmedSlip] = useState<ConfirmedReceipt | null>(
    null
  );
  const [reasonMode, setReasonMode] = useState<
    "clarify" | "reject" | "cancel" | null
  >(null);
  const [reasonText, setReasonText] = useState("");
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
    setFormDentistId(
      appt.assigned_dentist_id ||
        appt.preferred_dentist_id ||
        data.dentists[0]?.id ||
        "dentist-1"
    );
    setFormDate(appt.confirmed_date || appt.requested_date);
    setFormTime(
      appt.confirmed_time_ist ? appt.confirmed_time_ist.slice(0, 5) : "10:30"
    );
    setFormToken(
      appt.status === "CONFIRMED" && appt.token_number
        ? String(appt.token_number)
        : ""
    );
    setFormWait(String(appt.estimated_wait_minutes ?? 10));
    setFormNote(appt.admin_notes || "");
  }, [appt, data.dentists, isDentistOnly]);

  const suggestedNextToken = getNextTokenSuggestion(data.appointments, formDate);
  const activeDoc = (appt.confirmation_documents ?? []).find(
    (d) => d.generation_status === "GENERATED"
  );

  const handleConfirmOrReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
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
        onNotify(resJson.error || "Failed to update patient demographics.", true);
        return;
      }
      setEditingDemographics(false);
      onNotify("Patient age & guardian details updated.");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/40 backdrop-blur-[1px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Appointment Details ${appt.booking_ref}`}
    >
      <div className="bg-white w-full max-w-lg h-full overflow-y-auto border-l border-slate-200 shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-navy-900 text-white">
                {appt.booking_ref}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_BADGE[appt.status]}`}
              >
                {appt.status}
              </span>
              {appt.status !== "PENDING" && appt.token_number ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-600 text-white">
                  Token #{appt.token_number}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
                  No token assigned
                </span>
              )}
            </div>
            <h2 className="text-base font-extrabold text-navy-900 truncate">
              {appt.patient?.full_name || "Patient"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment details"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-5 space-y-5 flex-1">
          {/* Step 1: Patient & Booking Request Review */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Patient Booking Details
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="text-slate-500 block">Age / Gender</span>
                <strong className="text-navy-900">
                  {appt.patient?.age !== null && appt.patient?.age !== undefined
                    ? `${appt.patient.age} yrs`
                    : "Age not set"}
                  {" • "}
                  {appt.patient?.gender || "Gender not set"}
                </strong>
                {!isDentistOnly && appt.patient?.id && (
                  <button
                    type="button"
                    onClick={() => setEditingDemographics((p) => !p)}
                    className="block mt-1 text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    {editingDemographics ? "Close Edit" : "Record / Edit Age & Guardian"}
                  </button>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">Mobile Number</span>
                <strong className="text-navy-900">
                  {appt.patient?.mobile_e164 || "—"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Preferred Dentist</span>
                <strong className="text-navy-900">
                  {appt.preferred_dentist_label}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Requested Date</span>
                <strong className="text-navy-900">
                  {formatHumanIstDate(appt.requested_date)}
                </strong>
              </div>
              {appt.patient?.email && (
                <div className="col-span-2">
                  <span className="text-slate-500 block">Email</span>
                  <strong className="text-navy-900">{appt.patient.email}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-500 block">Payment Mode</span>
                <strong className="text-teal-800">Pay at Clinic</strong>
              </div>
              <div>
                <span className="text-slate-500 block">WhatsApp Consent</span>
                <strong className="text-navy-900">
                  {appt.consent_records?.[0]?.whatsapp_updates_consent
                    ? "Updates Opt-In"
                    : "Not Opted In"}
                </strong>
              </div>
            </div>

            {appt.requires_reception_verification && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 font-semibold">
                Minor Patient (&lt;18): Verify guardian (
                {appt.patient?.guardian_name || "Guardian"}) before confirming.
              </div>
            )}

            {editingDemographics && !isDentistOnly && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-navy-900 mb-1">
                      Age (Years)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={115}
                      value={demoAge}
                      onChange={(e) => setDemoAge(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-navy-900 mb-1">
                      Gender
                    </label>
                    <select
                      value={demoGender}
                      onChange={(e) => setDemoGender(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900 bg-white"
                    >
                      <option value="">Not set</option>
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
                      placeholder="Parent / guardian full name *"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900"
                    />
                    <label className="flex items-center gap-2 text-[11px] text-navy-900 cursor-pointer">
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
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDemographics}
                    className="px-3 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Save Patient Details
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Confirmed Appointment Summary & PDF/QR Controls */}
          {appt.status === "CONFIRMED" && !editingSlot && (
            <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-teal-900 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>Confirmed Appointment Slot</span>
                </div>
                {activeDoc && (
                  <span className="font-mono text-[11px] font-bold text-teal-800">
                    {confirmedSlip?.documentNumber || activeDoc.document_number}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 bg-white rounded-xl border border-slate-200 p-3">
                <div>
                  <span className="text-slate-500 block">Assigned Dentist</span>
                  <strong className="text-navy-900">
                    {appt.assigned_dentist?.full_name || "Assigned"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Daily Token #</span>
                  <strong className="text-teal-700 text-sm">
                    Token #{appt.token_number}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Confirmed Date</span>
                  <strong className="text-navy-900">
                    {appt.confirmed_date ? formatHumanIstDate(appt.confirmed_date) : "—"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Confirmed Time</span>
                  <strong className="text-navy-900">
                    {formatTime24To12Ist(appt.confirmed_time_ist)} IST
                  </strong>
                </div>
              </div>

              {!waConnected && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-950">
                  <PhoneCall className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      WhatsApp Not Connected (Demo/Simulated Mode)
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      No real WhatsApp message was sent. Please call or contact{" "}
                      <strong>{appt.patient?.mobile_e164}</strong> manually with
                      their confirmed date, time, and{" "}
                      <strong>Token #{appt.token_number}</strong>.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/admin/appointments/${appt.id}/slip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5 text-teal-300" />
                  <span>Confirmation PDF</span>
                </a>
                {confirmedSlip?.verificationUrl && (
                  <Link
                    href={confirmedSlip.verificationUrl}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-navy-900 text-xs font-bold hover:bg-slate-50"
                  >
                    <QrCode className="w-3.5 h-3.5 text-teal-600" />
                    <span>Verify QR ({confirmedSlip.verificationCode})</span>
                  </Link>
                )}
                {!isDentistOnly && (
                  <button
                    type="button"
                    onClick={() => setEditingSlot(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-navy-900 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-slate-600" />
                    <span>Reschedule</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Confirmation / Reschedule Form */}
          {editingSlot && !isDentistOnly && (
            <form
              onSubmit={handleConfirmOrReschedule}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  {appt.status === "CONFIRMED"
                    ? "Reschedule & Regenerate Slip"
                    : "Confirm Slot & Assign Daily Token"}
                </p>
                {appt.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => setEditingSlot(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-navy-900 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Assigned Dentist *
                </label>
                <select
                  value={formDentistId}
                  onChange={(e) => setFormDentistId(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 bg-white"
                >
                  {data.dentists.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.specialisation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-navy-900 mb-1">
                    Confirmed Date (IST) *
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-navy-900 mb-1">
                    Confirmed Time (IST) *
                  </label>
                  <input
                    type="time"
                    required
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormTime(t)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      formTime === t
                        ? "bg-teal-600 border-teal-600 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {formatTime24To12Ist(t)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-navy-900 mb-1">
                    Daily Token #
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder={`Auto (Next #${suggestedNextToken})`}
                    value={formToken}
                    onChange={(e) => setFormToken(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    {appt.status === "CONFIRMED" &&
                    appt.confirmed_date === formDate
                      ? "Preserves current token on same day unless changed."
                      : `Leave blank for server auto-token (Next #${suggestedNextToken}).`}
                  </p>
                </div>
                <div>
                  <label className="block font-bold text-navy-900 mb-1">
                    Est. Wait (mins)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={formWait}
                    onChange={(e) => setFormWait(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Reception Note (Optional)
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Front desk scheduling note"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 text-teal-300" />
                <span>
                  {busy
                    ? "Saving & Generating Slip..."
                    : appt.status === "CONFIRMED"
                      ? "Save Reschedule & Generate New Slip"
                      : "Confirm Appointment & Assign Token"}
                </span>
              </button>
            </form>
          )}

          {/* Queue & Status Actions */}
          <section className="rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Visit Queue &amp; Status Actions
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
                          `${appt.booking_ref} marked ARRIVED.`
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 font-bold cursor-pointer"
                    >
                      Mark Arrived
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleSimpleAction(
                        { action: "complete" },
                        `${appt.booking_ref} marked COMPLETED.`
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-bold cursor-pointer"
                  >
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleSimpleAction(
                        { action: "no_show" },
                        `${appt.booking_ref} marked NO-SHOW.`
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 font-bold cursor-pointer"
                  >
                    No-Show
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
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-800 font-bold cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Clarify</span>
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}

              {!isDentistOnly &&
                ["PENDING", "CONFIRMED"].includes(appt.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      setReasonMode("cancel");
                      setReasonText("");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-bold cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancel Appointment</span>
                  </button>
                )}

              {appt.status === "COMPLETED" && (
                <a
                  href={`/api/admin/appointments/${appt.id}/slip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-navy-900 font-bold hover:bg-slate-50"
                >
                  <FileDown className="w-3.5 h-3.5 text-teal-600" />
                  <span>Download PDF Slip</span>
                </a>
              )}
            </div>

            {reasonMode && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <textarea
                  rows={2}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  placeholder={`Enter reason for ${reasonMode}...`}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReasonMode(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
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
                          : { action: reasonMode, reason: reasonText.trim() },
                        `${appt.booking_ref} updated.`
                      )
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Confirm Update
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function AdminOverviewModule({
  data,
  onRefresh,
  onNotify,
  onJumpToAppointments,
  onOpenDentists,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  onJumpToAppointments: (tabKey?: AppointmentsTabKey, statusFilter?: string) => void;
  onOpenDentists: () => void;
}) {
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);
  const selectedAppt =
    data.appointments.find((a) => a.id === selectedApptId) ?? null;

  const pendingList = data.appointments.filter(
    (a) => a.status === "PENDING" || a.status === "CLARIFICATION_REQUESTED"
  );
  const todaysList = data.appointments
    .filter(
      (a) =>
        (a.confirmed_date === data.todayIst ||
          (!a.confirmed_date && a.requested_date === data.todayIst)) &&
        a.status !== "CANCELLED" &&
        a.status !== "REJECTED"
    )
    .sort((a, b) => (a.token_number ?? 999) - (b.token_number ?? 999));

  const kpiCards: Array<{
    label: string;
    value: number;
    tab: AppointmentsTabKey;
    status: string;
    accent: string;
  }> = [
    {
      label: "Pending Requests",
      value: data.stats.pending,
      tab: "PENDING",
      status: "ALL",
      accent: "border-l-amber-500",
    },
    {
      label: "Today's Appointments",
      value: data.stats.today,
      tab: "TODAY",
      status: "ALL",
      accent: "border-l-navy-900",
    },
    {
      label: "Confirmed Appointments",
      value: data.stats.confirmed,
      tab: "ALL",
      status: "CONFIRMED",
      accent: "border-l-teal-600",
    },
    {
      label: "Arrived Patients",
      value: data.stats.arrivedToday,
      tab: "TODAY",
      status: "ALL",
      accent: "border-l-sky-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome Banner + Today's Date */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-lg font-extrabold text-navy-900">
            Welcome back, {data.staff.fullName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatHumanIstDate(data.todayIst)} (IST) • Live clinic appointments &amp; queue summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!data.whatsappStatus?.connected && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
              WhatsApp: Not Connected (Manual patient contact active)
            </span>
          )}
          <button
            type="button"
            onClick={() => onJumpToAppointments("PENDING", "ALL")}
            className="px-3.5 py-1.5 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 transition-colors cursor-pointer"
          >
            Review Pending ({data.stats.pending})
          </button>
          <button
            type="button"
            onClick={onOpenDentists}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-navy-900 hover:bg-slate-50 cursor-pointer"
          >
            Dentists &amp; Schedule
          </button>
        </div>
      </div>

      {/* 4 Compact Real-Data Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onJumpToAppointments(card.tab, card.status)}
            className={`text-left rounded-2xl bg-white border border-slate-200 border-l-4 ${card.accent} p-4 hover:border-teal-400 transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.04)] cursor-pointer`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="text-2xl font-extrabold text-navy-900 mt-1">
              {card.value}
            </p>
          </button>
        ))}
      </div>

      {/* Pending Requests Near Top */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-navy-900">
              Pending Requests
            </h3>
            <p className="text-[11px] text-slate-500">
              Awaiting receptionist dentist, time-slot &amp; daily token assignment
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToAppointments("PENDING", "ALL")}
            className="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
          >
            Open Appointments →
          </button>
        </div>

        {pendingList.length === 0 ? (
          <p className="text-xs text-slate-500 px-5 py-8 text-center">
            No pending appointment requests right now.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingList.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
                      {a.booking_ref}
                    </span>
                    <span className="text-sm font-bold text-navy-900">
                      {a.patient?.full_name || "Patient"}
                    </span>
                    <span className="text-xs text-slate-500">
                      {a.patient?.mobile_e164}
                    </span>
                    {a.requires_reception_verification && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                        Minor &lt;18
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Preferred: {a.preferred_dentist_label} • Requested:{" "}
                    {formatHumanIstDate(a.requested_date)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedApptId(a.id)}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Review &amp; Confirm</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Today's Appointment List Below */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-navy-900">
              Today&apos;s Appointment List
            </h3>
            <p className="text-[11px] text-slate-500">
              {formatHumanIstDate(data.todayIst)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToAppointments("TODAY", "ALL")}
            className="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
          >
            View All Today →
          </button>
        </div>

        {todaysList.length === 0 ? (
          <p className="text-xs text-slate-500 px-5 py-8 text-center">
            No appointments scheduled for today yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {todaysList.map((a) => (
              <div
                key={a.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <div className="w-14 shrink-0 text-center">
                    {a.token_number && a.status !== "PENDING" ? (
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-extrabold">
                        #{a.token_number}
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-1 rounded-lg bg-amber-50 text-amber-800 text-[10px] font-bold">
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">
                      {a.patient?.full_name || "Patient"}{" "}
                      <span className="font-mono text-[11px] font-normal text-slate-500">
                        ({a.booking_ref})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {a.confirmed_time_ist
                        ? `${formatTime24To12Ist(a.confirmed_time_ist)} IST`
                        : "Time unassigned"}{" "}
                      • {a.assigned_dentist?.full_name || a.preferred_dentist_label}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[a.status]}`}
                  >
                    {a.status === "CONFIRMED" ? a.queue_status : a.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedApptId(a.id)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-navy-900 hover:bg-slate-50 cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedAppt && (
        <AppointmentDetailsDrawer
          appt={selectedAppt}
          data={data}
          onClose={() => setSelectedApptId(null)}
          onRefresh={onRefresh}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

export function AdminAppointmentsModule({
  data,
  initialTab = "PENDING",
  initialStatusFilter = "ALL",
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  initialTab?: AppointmentsTabKey;
  initialStatusFilter?: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [tab, setTab] = useState<AppointmentsTabKey>(initialTab);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [search, setSearch] = useState("");
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const selectedAppt =
    data.appointments.find((a) => a.id === selectedApptId) ?? null;

  const matchesTab = (a: DbAppointment) => {
    if (tab === "PENDING") {
      return a.status === "PENDING" || a.status === "CLARIFICATION_REQUESTED";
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
    if (tab === "ALL" && statusFilter !== "ALL" && a.status !== statusFilter) {
      return false;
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

  const tabs: Array<{ key: AppointmentsTabKey; label: string }> = [
    { key: "PENDING", label: `Pending (${data.stats.pending})` },
    { key: "TODAY", label: `Today (${data.stats.today})` },
    { key: "UPCOMING", label: "Upcoming" },
    { key: "ALL", label: `All (${data.stats.total})` },
  ];

  return (
    <div className="space-y-4">
      {/* Simple Tabs + Search */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === item.key
                  ? "bg-navy-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {tab === "ALL" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter appointments by status"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CLARIFICATION_REQUESTED">Clarification</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REJECTED">Rejected</option>
              <option value="NO_SHOW">No-Show</option>
            </select>
          )}
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, +91, ref..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-navy-900 focus:outline-none focus:border-teal-600"
            />
          </div>
        </div>
      </div>

      {/* Compact Appointments Table / Mobile Cards */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {filtered.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center">
            No appointments match your current tab or search.
          </p>
        ) : (
          <>
            {/* Desktop Clean Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-bold">Ref</th>
                    <th className="py-3 px-4 font-bold">Patient</th>
                    <th className="py-3 px-4 font-bold">Dentist</th>
                    <th className="py-3 px-4 font-bold">Date &amp; Time</th>
                    <th className="py-3 px-4 font-bold">Token</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((appt) => (
                    <tr
                      key={appt.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-navy-900 whitespace-nowrap">
                        {appt.booking_ref}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-navy-900">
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
                            <span className="font-semibold text-navy-900 block">
                              {appt.confirmed_date}
                            </span>
                            <span className="text-[11px] text-teal-700 font-semibold">
                              {formatTime24To12Ist(appt.confirmed_time_ist)} IST
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="text-slate-700 block">
                              Req: {appt.requested_date}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Time pending
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {appt.status !== "PENDING" && appt.token_number ? (
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 font-bold">
                            #{appt.token_number}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[appt.status]}`}
                        >
                          {appt.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedApptId(appt.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                          <span>
                            {appt.status === "PENDING" ? "Confirm" : "View Details"}
                          </span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Compact Rows */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((appt) => (
                <div key={appt.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-navy-900">
                      {appt.booking_ref}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {appt.status !== "PENDING" && appt.token_number && (
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px] font-bold">
                          #{appt.token_number}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[appt.status]}`}
                      >
                        {appt.status}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      {appt.patient?.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {appt.patient?.mobile_e164} •{" "}
                      {appt.confirmed_date
                        ? `${appt.confirmed_date} ${formatTime24To12Ist(appt.confirmed_time_ist)}`
                        : `Req: ${appt.requested_date}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedApptId(appt.id)}
                    className="w-full py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-navy-900 hover:bg-teal-50 cursor-pointer"
                  >
                    {appt.status === "PENDING"
                      ? "Review & Confirm Slot"
                      : "View Appointment Details"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {selectedAppt && (
        <AppointmentDetailsDrawer
          appt={selectedAppt}
          data={data}
          onClose={() => setSelectedApptId(null)}
          onRefresh={onRefresh}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
