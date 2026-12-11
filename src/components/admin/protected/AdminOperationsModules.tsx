"use client";

import { useState, type FormEvent } from "react";
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  FileDown,
  MessageSquare,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import type { AdminDashboardSnapshot } from "./adminTypes";
import { formatTime24To12Ist } from "@/lib/timezone/ist";
import { FOLLOW_UP_TEMPLATES } from "@/lib/whatsapp/templates";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function AdminPatientsModule({ data }: { data: AdminDashboardSnapshot }) {
  const [search, setSearch] = useState("");
  const filtered = data.patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return `${p.full_name} ${p.mobile_e164} ${p.email || ""}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-navy-900">
            Patient Directory (Minimal Contact &amp; Consent Records)
          </h2>
          <p className="text-xs text-slate-500">
            Shows contact details, optional reception-recorded age/gender, and appointment history.
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient name or +91..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 sm:w-64"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((p) => {
          const history = data.appointments.filter((a) => a.patient_id === p.id);
          const latestConsent = history[0]?.consent_records?.[0];
          return (
            <div
              key={p.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-navy-900">
                    {p.full_name}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {p.age !== null && p.age !== undefined ? `${p.age} yrs` : "Age not recorded"} •{" "}
                    {p.gender || "Gender not recorded"} • {p.mobile_e164}
                  </p>
                  {p.email && <p className="text-xs text-slate-500">{p.email}</p>}
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-navy-900 text-[11px] font-bold">
                  {history.length} visit{history.length === 1 ? "" : "s"}
                </span>
              </div>

              {p.is_minor && (
                <p className="text-xs rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-950 font-semibold">
                  Minor Patient • Guardian: {p.guardian_name || "Pending"}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                  Updates: {latestConsent?.whatsapp_updates_consent ? "Yes" : "Recorded"}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                  Follow-Ups:{" "}
                  {latestConsent?.post_visit_followup_consent ? "Opted In" : "Opted Out"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminDentistsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [spec, setSpec] = useState("");
  const [exDate, setExDate] = useState("");
  const [exDentistId, setExDentistId] = useState("");
  const [exType, setExType] = useState<"holiday" | "blocked_slot">("holiday");
  const [exStart, setExStart] = useState("13:00");
  const [exEnd, setExEnd] = useState("14:00");
  const [exReason, setExReason] = useState("");

  const canEditProfiles = ["owner", "administrator"].includes(data.staff.role);
  const canEditSchedules = ["owner", "administrator", "receptionist"].includes(
    data.staff.role
  );
  const visibleDentists =
    data.staff.role === "dentist" && data.staff.linkedDentistId
      ? data.dentists.filter((d) => d.id === data.staff.linkedDentistId)
      : data.dentists;

  const handleAddDentist = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/dentists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "upsert_dentist",
        fullName: name,
        specialisation: spec,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Failed to add dentist.", true);
    onNotify(`Saved dentist profile ${name}.`);
    setName("");
    setSpec("");
    await onRefresh();
  };

  const handleToggleDay = async (
    dentistId: string,
    dayOfWeek: number,
    isWorkingDay: boolean,
    startTimeIst: string,
    endTimeIst: string
  ) => {
    const res = await fetch("/api/admin/dentists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "upsert_schedule",
        dentistId,
        dayOfWeek,
        isWorkingDay,
        startTimeIst: startTimeIst.slice(0, 5),
        endTimeIst: endTimeIst.slice(0, 5),
      }),
    });
    if (!res.ok) return onNotify("Failed to update working day.", true);
    onNotify("Updated schedule.");
    await onRefresh();
  };

  const handleAddException = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/dentists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "add_exception",
        dentistId: exDentistId || null,
        exceptionDate: exDate,
        exceptionType: exType,
        startTimeIst: exType === "blocked_slot" ? exStart : undefined,
        endTimeIst: exType === "blocked_slot" ? exEnd : undefined,
        reason: exReason,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Failed to add exception.", true);
    onNotify("Schedule exception saved.");
    setExReason("");
    await onRefresh();
  };

  const handleDeleteException = async (id: string) => {
    await fetch("/api/admin/dentists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "delete_exception", exceptionId: id }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {canEditProfiles && (
        <form
          onSubmit={handleAddDentist}
          className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-end"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-navy-900 mb-1">
              Add Dentist Full Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Clinician Name"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
            />
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-navy-900 mb-1">
              Specialisation
            </label>
            <input
              required
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              placeholder="Orthodontics & Aligners"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Dentist</span>
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleDentists.map((d) => {
          const docSched = data.schedules.filter((s) => s.dentist_id === d.id);
          return (
            <div
              key={d.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <div>
                <h3 className="text-sm font-extrabold text-navy-900">
                  {d.full_name}
                </h3>
                <p className="text-xs font-semibold text-teal-700">
                  {d.specialisation}
                </p>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((dayLabel, dow) => {
                  const row = docSched.find((s) => s.day_of_week === dow);
                  const working = row ? row.is_working_day : dow !== 0;
                  return (
                    <button
                      key={dayLabel}
                      type="button"
                      disabled={!canEditSchedules}
                      onClick={() =>
                        canEditSchedules &&
                        handleToggleDay(
                          d.id,
                          dow,
                          !working,
                          row?.start_time_ist || "09:30",
                          row?.end_time_ist || "20:00"
                        )
                      }
                      className={`p-2 rounded-xl border text-center text-[11px] font-bold ${
                        canEditSchedules ? "cursor-pointer" : "cursor-default"
                      } ${
                        working
                          ? "bg-teal-50 border-teal-300 text-teal-900"
                          : "bg-slate-100 border-slate-200 text-slate-400"
                      }`}
                    >
                      {dayLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Holidays & Blocked Slots */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <h3 className="text-sm font-extrabold text-navy-900">
          Clinic Holidays &amp; Blocked Time Slots
        </h3>
        {canEditSchedules && (
        <form
          onSubmit={handleAddException}
          className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end"
        >
          <select
            value={exDentistId}
            onChange={(e) => setExDentistId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">All Clinic (Clinic-Wide)</option>
            {data.dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={exDate}
            onChange={(e) => setExDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            value={exType}
            onChange={(e) => setExType(e.target.value as "holiday" | "blocked_slot")}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="holiday">Full Day Holiday</option>
            <option value="blocked_slot">Blocked Time Slot</option>
          </select>
          {exType === "blocked_slot" ? (
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={exStart}
                onChange={(e) => setExStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs"
              />
              <input
                type="time"
                value={exEnd}
                onChange={(e) => setExEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs"
              />
            </div>
          ) : (
            <input
              type="text"
              value={exReason}
              onChange={(e) => setExReason(e.target.value)}
              placeholder="Holiday reason"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
          >
            Add Block / Holiday
          </button>
        </form>
        )}

        <div className="space-y-2">
          {data.exceptions.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
            >
              <span>
                <strong>{ex.exception_date}</strong> • {ex.exception_type}{" "}
                {ex.start_time_ist ? `(${ex.start_time_ist.slice(0, 5)}–${ex.end_time_ist?.slice(0, 5)})` : ""}{" "}
                • {ex.dentist_id || "All Dentists"}
                {ex.reason ? ` — ${ex.reason}` : ""}
              </span>
              {canEditSchedules && (
                <button
                  type="button"
                  onClick={() => handleDeleteException(ex.id)}
                  aria-label="Delete schedule exception"
                  className="text-rose-600 hover:text-rose-800 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminQueueModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const confirmedQueue = data.appointments
    .filter((a) => a.status === "CONFIRMED" || (a.status === "COMPLETED" && a.confirmed_date === data.todayIst))
    .sort((a, b) => (a.token_number ?? 999) - (b.token_number ?? 999));

  const currentToken = confirmedQueue.find((a) => a.queue_status === "IN_CONSULTATION");
  const nextPatient = confirmedQueue.find((a) => a.queue_status === "ARRIVED") ||
    confirmedQueue.find((a) => a.queue_status === "WAITING");

  const updateQueue = async (id: string, queueStatus: string) => {
    const res = await fetch(`/api/admin/appointments/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "queue_update", queueStatus }),
    });
    if (!res.ok) return onNotify("Failed to update queue state.", true);
    onNotify(`Queue updated to ${queueStatus}.`);
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-navy-900 text-white p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
            Current Token in Consultation
          </p>
          <p className="text-2xl font-extrabold">
            {currentToken
              ? `Token #${currentToken.token_number} — ${currentToken.patient?.full_name}`
              : "None in consultation"}
          </p>
        </div>
        <div className="rounded-2xl bg-teal-50 border border-teal-200 p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Next Patient Up
          </p>
          <p className="text-2xl font-extrabold text-navy-900">
            {nextPatient
              ? `Token #${nextPatient.token_number} — ${nextPatient.patient?.full_name}`
              : "Queue clear"}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {confirmedQueue.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-navy-900 text-white text-xs font-extrabold">
                  Token #{a.token_number ?? "-"}
                </span>
                <span className="text-sm font-bold text-navy-900">
                  {a.patient?.full_name}
                </span>
                <span className="text-xs font-semibold text-teal-700">
                  [{a.queue_status}]
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {a.confirmed_date} at {formatTime24To12Ist(a.confirmed_time_ist)} IST •{" "}
                {a.assigned_dentist?.full_name || "Assigned Dentist"}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["WAITING", "ARRIVED", "IN_CONSULTATION", "COMPLETED"] as const).map((qState) => (
                <button
                  key={qState}
                  type="button"
                  onClick={() => updateQueue(a.id, qState)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    a.queue_status === qState
                      ? "bg-navy-900 text-white border-navy-900"
                      : "bg-white text-navy-900 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {qState.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDocumentsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    type: "token" | "record";
    payload: Record<string, unknown>;
  } | null>(null);

  const handleLookup = async (e: FormEvent, markCheckedVerified = false) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupBusy(true);
    try {
      const res = await fetch("/api/admin/documents/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_lookup",
          query: lookupQuery.trim(),
          markCheckedVerified,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Lookup failed.", true);
        setLookupResult(null);
        return;
      }
      if (j.verification) {
        setLookupResult({ type: "token", payload: j.verification });
      } else if (j.appointmentRecord) {
        setLookupResult({ type: "record", payload: j.appointmentRecord });
      }
      if (markCheckedVerified) {
        onNotify("QR check-in verification recorded.");
        await onRefresh();
      }
    } finally {
      setLookupBusy(false);
    }
  };

  const handleRevoke = async (appointmentId: string, bookingRef: string) => {
    const res = await fetch("/api/admin/documents/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revoke",
        appointmentId,
        reason: `Revoked by reception for ${bookingRef}`,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Unable to revoke slip.", true);
    onNotify(`Confirmation document & QR revoked for ${bookingRef}.`);
    await onRefresh();
  };

  const handleRegenerate = async (appointmentId: string, bookingRef: string) => {
    const res = await fetch("/api/admin/documents/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "regenerate",
        appointmentId,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Unable to regenerate slip.", true);
    onNotify(
      `Issued fresh slip revision (${j.document?.document_number || bookingRef}); previous QR token revoked.`
    );
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              Admin Reference &amp; QR Verification Console
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Search booking reference (SC-...), QR code (SCQR-...), or paste a scanned verification URL to confirm live database authenticity.
            </p>
          </div>
          <QrCode className="w-5 h-5 text-teal-600 shrink-0" />
        </div>

        <form onSubmit={(e) => handleLookup(e, false)} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Enter SC-2026-..., SCQR-..., or /verify-appointment/..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-navy-900"
            />
          </div>
          <button
            type="submit"
            disabled={lookupBusy}
            className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
          >
            Verify Record
          </button>
          <button
            type="button"
            disabled={lookupBusy}
            onClick={(e) => handleLookup(e, true)}
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mark Reception Verified</span>
          </button>
        </form>

        {lookupResult && (
          <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] overflow-x-auto text-navy-900">
            {JSON.stringify(lookupResult.payload, null, 2)}
          </pre>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4">
        <h3 className="text-sm font-extrabold text-navy-900">
          Appointment Confirmation Slips (A4 PDF Only — Approved Visits Only)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Pending requests cannot generate a slip. Rescheduling supersedes prior slips and revokes their QR tokens automatically.
        </p>
      </div>

      <div className="space-y-2.5">
        {data.appointments.map((a) => {
          const docs = [...(a.confirmation_documents ?? [])].sort(
            (x, y) => y.version - x.version
          );
          const latestDoc = docs[0];
          const qrList = Array.isArray(a.verification_token)
            ? a.verification_token
            : a.verification_token
            ? [a.verification_token]
            : [];
          const latestQr = qrList[0];
          const isApproved = ["CONFIRMED", "COMPLETED"].includes(a.status);

          return (
            <div
              key={a.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <p className="font-bold text-navy-900 text-sm">
                  {a.booking_ref} — {a.patient?.full_name}{" "}
                  <span className="text-xs font-semibold text-teal-700">[{a.status}]</span>
                </p>
                <p className="text-slate-600">
                  QR Code:{" "}
                  <strong className="font-mono">
                    {latestQr?.verification_code || "Issued upon admin approval"}
                  </strong>{" "}
                  • Latest Document:{" "}
                  <strong>
                    {latestDoc
                      ? `${latestDoc.document_number} (${latestDoc.generation_status})`
                      : "None yet"}
                  </strong>
                </p>
              </div>

              {isApproved ? (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/api/admin/appointments/${a.id}/slip`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700"
                  >
                    <FileDown className="w-4 h-4 text-teal-300" />
                    <span>Download A4 PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRegenerate(a.id, a.booking_ref)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-navy-900 font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
                    <span>Re-issue New Revision</span>
                  </button>
                  {latestDoc?.generation_status === "GENERATED" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(a.id, a.booking_ref)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Revoke Slip</span>
                    </button>
                  )}
                </div>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                  Pending Approval — Slip Locked
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminWhatsAppModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [workerBusy, setWorkerBusy] = useState(false);
  const waStatus = data.whatsappStatus;
  const isConnected = Boolean(waStatus?.connected);

  const handleRunReminderWorker = async () => {
    setWorkerBusy(true);
    try {
      const res = await fetch("/api/whatsapp/process-reminders", {
        method: "POST",
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Unable to run reminder worker.", true);
        return;
      }
      if (!j.connected) {
        onNotify("WhatsApp Cloud API Not Connected — previews retained.", true);
        return;
      }
      onNotify(
        `Reminder worker finished: ${j.sent} sent, ${j.failed} failed, ${j.cancelled} suppressed.`
      );
      await onRefresh();
    } finally {
      setWorkerBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Cloud API Connection Card */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 text-xs ${
          isConnected
            ? "bg-teal-50 border-teal-200 text-teal-950"
            : "bg-amber-50 border-amber-300 text-amber-950"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold">
                WhatsApp Cloud API Status:{" "}
                <span className={isConnected ? "text-teal-800" : "text-rose-800"}>
                  {isConnected ? "CONNECTED (Production Active)" : "Not Connected (Disabled — Preview Only)"}
                </span>
              </p>
              <p className="mt-0.5 leading-relaxed">
                {isConnected
                  ? "Official Meta Cloud API template messaging + A4 Confirmation PDF uploads are active. Automated reminders dispatch 60 minutes before confirmed IST slots."
                  : "Meta Business Platform credentials are missing in server environment variables. No real WhatsApp messages are dispatched; confirmation previews and 60-minute IST reminder schedules are logged locally in Supabase for review."}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={workerBusy}
            onClick={handleRunReminderWorker}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-teal-300" />
            <span>{workerBusy ? "Checking..." : "Run 60-Min Reminder Worker"}</span>
          </button>
        </div>

        {!isConnected && waStatus?.missingEnv && waStatus.missingEnv.length > 0 && (
          <div className="rounded-xl bg-white/80 border border-amber-200 px-3 py-2 text-[11px]">
            <strong>Missing Server Env Vars:</strong>{" "}
            <span className="font-mono">{waStatus.missingEnv.join(", ")}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200">
            Reminder Policy: Strictly 1 reminder (60 mins before IST slot; 30-min disabled)
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200">
            Webhook Endpoint: /api/webhooks/whatsapp (HMAC + Idempotent)
          </span>
        </div>
      </div>

      {/* Queued Jobs & Delivery Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-navy-900">
            Notification &amp; 60-Min Reminder Jobs ({data.notificationJobs.length})
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {data.notificationJobs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Approve an appointment to queue confirmation + 60-min IST reminder jobs.
              </p>
            ) : (
              data.notificationJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-navy-900">
                    <span>{job.job_type}</span>
                    <div className="flex items-center gap-1.5">
                      {job.pdf_attached && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px]">
                          PDF Attached
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px]">
                        {job.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-slate-600 whitespace-pre-line">{job.payload_preview}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 font-mono">
                    <span>Sched: {new Date(job.scheduled_for).toLocaleString()}</span>
                    {job.template_name && <span>Tpl: {job.template_name}</span>}
                    {job.provider_message_id && <span>WAMID: {job.provider_message_id}</span>}
                  </div>
                  {job.last_error && (
                    <p className="text-[11px] text-rose-700 font-semibold">{job.last_error}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-navy-900">
            Webhook &amp; Delivery Logs ({data.notificationLogs.length})
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {data.notificationLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No webhook or outbound delivery events recorded yet.
              </p>
            ) : (
              data.notificationLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-navy-900">
                    <span>
                      {log.recipient_masked} •{" "}
                      <span className="text-[10px] text-slate-500 uppercase">
                        {log.event_direction || "OUTBOUND"}
                      </span>
                    </span>
                    <span className="text-teal-700">{log.delivery_status}</span>
                  </div>
                  <p className="text-slate-600">{log.payload_summary}</p>
                  {log.error_detail && (
                    <p className="text-[11px] text-rose-700 font-semibold">
                      Error: {log.error_detail}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminFollowUpsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const completedAppts = data.appointments.filter((a) => a.status === "COMPLETED");
  const [selectedApptId, setSelectedApptId] = useState(completedAppts[0]?.id || "");
  const [templateId, setTemplateId] = useState<string>(FOLLOW_UP_TEMPLATES[0].id);
  const [followDate, setFollowDate] = useState("");
  const [followTime, setFollowTime] = useState("10:30");
  const [reason, setReason] = useState("Routine post-visit recovery & comfort check-in");
  const [customMessage, setCustomMessage] = useState("");

  const selectedAppt = completedAppts.find((a) => a.id === selectedApptId);
  const selectedConsent = Boolean(selectedAppt?.consent_records?.[0]?.post_visit_followup_consent);

  const suggestSevenDaysLater = () => {
    const base = selectedAppt?.confirmed_date || data.todayIst;
    const dt = new Date(`${base}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + 7);
    const iso = dt.toISOString().slice(0, 10);
    setFollowDate(iso);
    const tpl = FOLLOW_UP_TEMPLATES.find((t) => t.id === templateId) || FOLLOW_UP_TEMPLATES[0];
    setCustomMessage(
      tpl.buildText(
        selectedAppt?.patient?.full_name || "Patient",
        selectedAppt?.assigned_dentist?.full_name || "Clinic Dentist",
        iso,
        data.clinicConfig?.clinic_name || "SmileCraft Dental Studio"
      )
    );
  };

  const handleSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedApptId) {
      return onNotify("Please select a COMPLETED appointment first.", true);
    }
    const res = await fetch("/api/admin/follow-ups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "schedule",
        appointmentId: selectedApptId,
        scheduledDate: followDate,
        scheduledTimeIst: followTime,
        templateName: templateId,
        followUpReason: reason,
        messagePreview: customMessage || undefined,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Unable to schedule follow-up.", true);
    onNotify(
      j.cloudConnected
        ? "Post-visit follow-up scheduled cleanly."
        : "Post-visit follow-up saved in preview mode (WhatsApp Cloud API Not Connected)."
    );
    await onRefresh();
  };

  const handleCancelFollowUp = async (followUpId: string) => {
    const res = await fetch("/api/admin/follow-ups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", followUpId }),
    });
    if (!res.ok) return onNotify("Failed to cancel follow-up.", true);
    onNotify("Follow-up cancelled.");
    await onRefresh();
  };

  const handleRescheduleFollowUp = async (followUpId: string) => {
    const nextDate = window.prompt("Enter new follow-up date (YYYY-MM-DD):", data.todayIst);
    if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    const res = await fetch("/api/admin/follow-ups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reschedule",
        followUpId,
        scheduledDate: nextDate,
        scheduledTimeIst: "10:30",
      }),
    });
    if (!res.ok) return onNotify("Failed to reschedule follow-up.", true);
    onNotify(`Follow-up rescheduled to ${nextDate}.`);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-teal-50/75 border border-teal-200 p-4 text-xs text-teal-950 flex items-start gap-2.5">
        <CalendarClock className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <span>
          <strong>Admin-Controlled Follow-Up Scheduling:</strong> Follow-ups are NEVER sent
          automatically after 7 days. An authorised staff member must choose whether follow-up is
          required for a <strong>COMPLETED</strong> visit, verify separate optional post-visit consent,
          review the approved template message, and choose the exact date &amp; time.
        </span>
      </div>

      <form
        onSubmit={handleSchedule}
        className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs"
      >
        <h2 className="text-base font-extrabold text-navy-900">
          Schedule Post-Visit Follow-Up Message
        </h2>

        {completedAppts.length === 0 ? (
          <p className="text-slate-600 rounded-xl bg-slate-50 border border-slate-200 p-4">
            No appointments with status <strong>COMPLETED</strong> yet. Mark a confirmed visit as Completed first before scheduling a post-visit follow-up.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Completed Appointment *
                </label>
                <select
                  value={selectedApptId}
                  onChange={(e) => setSelectedApptId(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  {completedAppts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.booking_ref} — {a.patient?.full_name} ({a.confirmed_date || a.requested_date})
                    </option>
                  ))}
                </select>
                <p className={`mt-1 font-semibold ${selectedConsent ? "text-teal-700" : "text-rose-700"}`}>
                  {selectedConsent
                    ? "Separate Post-Visit Follow-Up Consent: OPTED IN"
                    : "Separate Post-Visit Follow-Up Consent: OPTED OUT (Blocked)"}
                </p>
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Approved Follow-Up Template *
                </label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  {FOLLOW_UP_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({t.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Follow-Up Date *
                </label>
                <input
                  type="date"
                  required
                  value={followDate}
                  onChange={(e) => setFollowDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Time (IST) *
                </label>
                <input
                  type="time"
                  required
                  value={followTime}
                  onChange={(e) => setFollowTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="button"
                onClick={suggestSevenDaysLater}
                className="px-3.5 py-2 rounded-xl border border-teal-300 bg-teal-50 text-teal-800 font-bold hover:bg-teal-100 cursor-pointer"
              >
                Suggest +7 Days &amp; Preview Text
              </button>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Internal Follow-Up Purpose *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Review Follow-Up Message Preview
              </label>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Click 'Suggest +7 Days & Preview Text' or review message..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedConsent}
              className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              Schedule Admin Follow-Up
            </button>
          </>
        )}
      </form>

      <div className="space-y-2.5">
        <h3 className="text-sm font-extrabold text-navy-900">
          Scheduled Follow-Ups ({data.followUps.length})
        </h3>
        {data.followUps.map((f) => (
          <div
            key={f.id}
            className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-1">
              <p className="font-bold text-navy-900 text-sm">
                {f.scheduled_date} at {formatTime24To12Ist(f.scheduled_time_ist)} IST{" "}
                <span className="text-xs font-semibold text-teal-700">[{f.status}]</span>
              </p>
              <p className="text-slate-600">{f.follow_up_reason}</p>
              {f.message_preview && (
                <p className="text-[11px] text-slate-500 italic">{f.message_preview}</p>
              )}
            </div>
            {f.status === "SCHEDULED" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRescheduleFollowUp(f.id)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-navy-900 hover:bg-slate-50 cursor-pointer"
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  onClick={() => handleCancelFollowUp(f.id)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const cfg = data.clinicConfig;
  const [clinicName, setClinicName] = useState(cfg?.clinic_name || "SmileCraft Dental Studio");
  const [phone, setPhone] = useState(cfg?.contact_phone || "");
  const [whatsapp, setWhatsapp] = useState(cfg?.whatsapp_number || "");
  const [email, setEmail] = useState(cfg?.contact_email || "");
  const [address1, setAddress1] = useState(cfg?.address_line1 || "");
  const [consultFee, setConsultFee] = useState(
    cfg?.configured_consultation_fee !== null &&
      cfg?.configured_consultation_fee !== undefined
      ? String(cfg.configured_consultation_fee)
      : ""
  );

  const canEdit = ["owner", "administrator"].includes(data.staff.role);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clinicName,
        contactPhone: phone || null,
        whatsappNumber: whatsapp || null,
        contactEmail: email || null,
        addressLine1: address1 || null,
        configuredConsultationFee:
          consultFee.trim() !== "" ? Number(consultFee) : null,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Failed to update settings.", true);
    onNotify("Clinic configuration saved.");
    await onRefresh();
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 max-w-2xl text-xs"
    >
      <h2 className="text-base font-extrabold text-navy-900">
        Clinic Configuration &amp; Communication Settings
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold text-navy-900 mb-1">Clinic Name</label>
          <input
            disabled={!canEdit}
            value={clinicName}
            onChange={(e) => setClinicName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-navy-900 mb-1">Verified Contact Phone</label>
          <input
            disabled={!canEdit}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Pending verification"
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-navy-900 mb-1">Verified WhatsApp Number</label>
          <input
            disabled={!canEdit}
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="Pending WhatsApp Business setup"
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-navy-900 mb-1">Clinic Email</label>
          <input
            disabled={!canEdit}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Pending verification"
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-bold text-navy-900 mb-1">Verified Street Address</label>
          <input
            disabled={!canEdit}
            value={address1}
            onChange={(e) => setAddress1(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-navy-900 mb-1">
            Configured Consultation Fee (₹, Pay at Clinic)
          </label>
          <input
            disabled={!canEdit}
            type="number"
            min={0}
            step="0.01"
            value={consultFee}
            onChange={(e) => setConsultFee(e.target.value)}
            placeholder="Leave blank if set per visit"
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      {canEdit ? (
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 cursor-pointer"
        >
          Save Clinic Configuration
        </button>
      ) : (
        <p className="text-amber-800 font-semibold">
          Only Owner or Administrator accounts can update global clinic settings.
        </p>
      )}
    </form>
  );
}
