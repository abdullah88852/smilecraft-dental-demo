"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Ban,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileDown,
  IndianRupee,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type {
  AdminDashboardSnapshot,
  ClinicOpeningHourRow,
  DbPatient,
} from "./adminTypes";
import { formatTime24To12Ist } from "@/lib/timezone/ist";
import { FOLLOW_UP_TEMPLATES } from "@/lib/whatsapp/templates";
import {
  AdminEmptyState,
  AppointmentStatusBadge,
  ConfirmCancelDialog,
  formatHumanIstDate,
  formatShortIstDate,
  PatientQuickContactLinks,
  QUEUE_STATUS_META,
} from "./adminUiHelpers";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DEFAULT_HOURS: ClinicOpeningHourRow[] = [
  { day: "Monday – Saturday", time: "9:30 AM – 8:00 PM IST", closed: false },
  { day: "Sunday", time: "Closed", closed: true },
];

export function AdminPatientsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ageVal, setAgeVal] = useState("");
  const [genderVal, setGenderVal] = useState("");
  const [guardianVal, setGuardianVal] = useState("");
  const [guardianVerified, setGuardianVerified] = useState(false);
  const prefersReduced = useReducedMotion();

  const isDentistOnly = data.staff.role === "dentist";

  const filtered = data.patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return `${p.full_name} ${p.mobile_e164} ${p.email || ""}`
      .toLowerCase()
      .includes(q);
  });

  const selectedPatient: DbPatient | null =
    data.patients.find((p) => p.id === selectedPatientId) ?? null;

  const openPatientDetail = (p: DbPatient) => {
    setSelectedPatientId(p.id);
    setEditing(false);
    setAgeVal(p.age !== null && p.age !== undefined ? String(p.age) : "");
    setGenderVal(p.gender || "");
    setGuardianVal(p.guardian_name || "");
    setGuardianVerified(Boolean(p.guardian_verified));
  };

  const handleSavePatient = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/patients/${selectedPatient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: ageVal.trim() ? Number(ageVal.trim()) : null,
          gender: genderVal || null,
          guardianName: guardianVal.trim() || null,
          guardianVerified,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Unable to update patient details.", true);
        return;
      }
      setEditing(false);
      onNotify("Patient record updated.");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-navy-900">
            Patients ({data.patients.length})
          </h2>
          <p className="text-xs text-slate-600">
            Search patients to review contact preferences, reception demographics, and visit history.
          </p>
        </div>
        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, +91, email..."
            className="w-full min-h-[40px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-navy-900 focus:outline-none focus:border-teal-700"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={<Users className="w-5 h-5" />}
          title="No matching patients"
          description="Try searching by full name, mobile number, or clear the search box."
        />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Age &amp; gender</th>
                  <th className="py-3 px-4 font-semibold">Visits</th>
                  <th className="py-3 px-4 font-semibold">Consent</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const history = data.appointments.filter((a) => a.patient_id === p.id);
                  const latestConsent = history[0]?.consent_records?.[0];
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/70 transition-colors duration-150"
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-navy-900">{p.full_name}</p>
                        {p.email && <p className="text-[11px] text-slate-500">{p.email}</p>}
                      </td>
                      <td className="py-3 px-4 text-navy-900 font-medium whitespace-nowrap">
                        {p.mobile_e164}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {p.age !== null && p.age !== undefined ? `${p.age} yrs` : "Not set"} ·{" "}
                        {p.gender || "Not set"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-navy-900 font-semibold">
                          {history.length} visit{history.length === 1 ? "" : "s"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            latestConsent?.whatsapp_updates_consent
                              ? "bg-mint-100 text-teal-900 border-teal-200"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {latestConsent?.whatsapp_updates_consent ? "WhatsApp yes" : "No WhatsApp"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <PatientQuickContactLinks
                            mobileE164={p.mobile_e164}
                            patientName={p.full_name}
                            compact
                          />
                          <button
                            type="button"
                            onClick={() => openPatientDetail(p)}
                            className="min-h-[36px] px-3 rounded-lg bg-navy-900 text-white font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
                          >
                            View history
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
            {filtered.map((p) => {
              const history = data.appointments.filter((a) => a.patient_id === p.id);
              return (
                <div key={p.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{p.full_name}</p>
                      <p className="text-xs text-slate-600">
                        {p.mobile_e164} ·{" "}
                        {p.age !== null && p.age !== undefined ? `${p.age} yrs` : "Age not set"}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-mint-50 border border-teal-200 text-teal-900 text-[11px] font-semibold">
                      {history.length} visit{history.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <PatientQuickContactLinks
                      mobileE164={p.mobile_e164}
                      patientName={p.full_name}
                      compact
                    />
                    <button
                      type="button"
                      onClick={() => openPatientDetail(p)}
                      className="min-h-[36px] flex-1 px-3 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                    >
                      Details &amp; history
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Patient Detail Panel */}
      <AnimatePresence>
        {selectedPatient && (
          <motion.div
            key={selectedPatient.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-navy-950/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={`Patient details ${selectedPatient.full_name}`}
          >
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white w-full sm:max-w-lg h-full sm:border-l border-slate-200 shadow-2xl flex flex-col"
            >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-navy-900 truncate">
                  {selectedPatient.full_name}
                </h3>
                <p className="text-xs text-slate-600">{selectedPatient.mobile_e164}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatientId(null)}
                aria-label="Close patient details"
                className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mint-50/70 border border-teal-200 p-3.5">
                <PatientQuickContactLinks
                  mobileE164={selectedPatient.mobile_e164}
                  patientName={selectedPatient.full_name}
                />
                {!isDentistOnly && (
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
                  >
                    {editing ? "Close editor" : "Edit demographics"}
                  </button>
                )}
              </div>

              {editing && !isDentistOnly ? (
                <form
                  onSubmit={handleSavePatient}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-navy-900 mb-1">Age (years)</label>
                      <input
                        type="number"
                        min={1}
                        max={115}
                        value={ageVal}
                        onChange={(e) => setAgeVal(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-navy-900 mb-1">Gender</label>
                      <select
                        value={genderVal}
                        onChange={(e) => setGenderVal(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">Not recorded</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                  </div>
                  {ageVal.trim() !== "" && Number(ageVal) < 18 && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        required
                        value={guardianVal}
                        onChange={(e) => setGuardianVal(e.target.value)}
                        placeholder="Parent or guardian name *"
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        <span>Guardian verified at reception</span>
                      </label>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] px-4 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                  >
                    {busy ? "Saving..." : "Save changes"}
                  </button>
                </form>
              ) : (
                <div className="rounded-xl border border-slate-200 p-4 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500 block">Age</span>
                    <strong className="text-navy-900">
                      {selectedPatient.age !== null && selectedPatient.age !== undefined
                        ? `${selectedPatient.age} years`
                        : "Not recorded"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Gender</span>
                    <strong className="text-navy-900">
                      {selectedPatient.gender || "Not recorded"}
                    </strong>
                  </div>
                  {selectedPatient.email && (
                    <div className="col-span-2">
                      <span className="text-slate-500 block">Email</span>
                      <strong className="text-navy-900">{selectedPatient.email}</strong>
                    </div>
                  )}
                  {selectedPatient.is_minor && (
                    <div className="col-span-2 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-amber-950 font-medium">
                      Minor patient · Guardian: {selectedPatient.guardian_name || "Pending"}
                    </div>
                  )}
                </div>
              )}

              {/* Visit History */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-navy-900">
                  Visit history
                </h4>
                {(() => {
                  const history = data.appointments
                    .filter((a) => a.patient_id === selectedPatient.id)
                    .sort((a, b) =>
                      (b.confirmed_date || b.requested_date).localeCompare(
                        a.confirmed_date || a.requested_date
                      )
                    );
                  if (history.length === 0) {
                    return (
                      <p className="text-xs text-slate-500 rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
                        No appointments recorded for this patient yet.
                      </p>
                    );
                  }
                  return history.map((visit) => (
                    <div
                      key={visit.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-navy-900">
                          {visit.booking_ref}
                        </span>
                        <AppointmentStatusBadge
                          status={visit.status}
                          queueStatus={visit.queue_status}
                        />
                      </div>
                      <p className="text-navy-900 font-medium">
                        {visit.assigned_dentist?.full_name || visit.preferred_dentist_label}
                      </p>
                      <p className="text-slate-600">
                        {visit.confirmed_date
                          ? `${formatHumanIstDate(visit.confirmed_date)} · ${formatTime24To12Ist(visit.confirmed_time_ist)} IST`
                          : `Requested: ${formatHumanIstDate(visit.requested_date)}`}
                        {visit.token_number ? ` · Token #${visit.token_number}` : ""}
                      </p>
                      {visit.admin_notes && (
                        <p className="text-[11px] text-slate-500">Note: {visit.admin_notes}</p>
                      )}
                    </div>
                  ));
                })()}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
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
  const [exDate, setExDate] = useState(data.todayIst);
  const [exDentistId, setExDentistId] = useState("");
  const [exType, setExType] = useState<"holiday" | "blocked_slot">("holiday");
  const [exStart, setExStart] = useState("13:00");
  const [exEnd, setExEnd] = useState("14:00");
  const [exReason, setExReason] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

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
    if (busyKey) return;
    setBusyKey("add_dentist");
    try {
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
      onNotify(`Saved dentist profile for ${name}.`);
      setName("");
      setSpec("");
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveScheduleDay = async (
    dentistId: string,
    dayOfWeek: number,
    isWorkingDay: boolean,
    startTimeIst: string,
    endTimeIst: string
  ) => {
    const key = `${dentistId}:${dayOfWeek}`;
    setBusyKey(key);
    try {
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
      const j = await res.json();
      if (!res.ok) return onNotify(j.error || "Failed to update working day.", true);
      onNotify("Weekly schedule updated.");
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddException = async (e: FormEvent) => {
    e.preventDefault();
    if (exDate < data.todayIst) {
      onNotify("Holidays and blocked slots must be today or a future date.", true);
      return;
    }
    setBusyKey("add_exception");
    try {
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
      if (!res.ok) return onNotify(j.error || "Failed to save holiday or block.", true);
      onNotify("Holiday / blocked slot added.");
      setExReason("");
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteException = async (id: string) => {
    setBusyKey(`del:${id}`);
    try {
      const res = await fetch("/api/admin/dentists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "delete_exception", exceptionId: id }),
      });
      if (!res.ok) {
        onNotify("Unable to remove holiday or block.", true);
        return;
      }
      onNotify("Schedule exception removed.");
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const upcomingExceptions = data.exceptions.filter(
    (ex) => ex.exception_date >= data.todayIst
  );
  const pastExceptions = data.exceptions.filter(
    (ex) => ex.exception_date < data.todayIst
  );

  return (
    <div className="space-y-5">
      {canEditProfiles && (
        <form
          onSubmit={handleAddDentist}
          className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-end"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              Dentist full name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Clinician name"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
            />
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              Specialisation
            </label>
            <input
              required
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              placeholder="Orthodontics & Aligners"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
            />
          </div>
          <button
            type="submit"
            disabled={busyKey === "add_dentist"}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add dentist</span>
          </button>
        </form>
      )}

      {/* Weekly schedule cards */}
      <div className="space-y-4">
        {visibleDentists.map((d) => {
          const docSched = data.schedules.filter((s) => s.dentist_id === d.id);
          return (
            <section
              key={d.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{d.full_name}</h3>
                  <p className="text-xs text-teal-700 font-medium">{d.specialisation}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    d.is_active
                      ? "bg-mint-100 text-teal-900 border-teal-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {d.is_active ? "Active for bookings" : "Inactive"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {WEEKDAYS.map((dayLabel, dow) => {
                  const row = docSched.find((s) => s.day_of_week === dow);
                  const working = row ? row.is_working_day : dow !== 0;
                  const startVal = (row?.start_time_ist || "09:30").slice(0, 5);
                  const endVal = (row?.end_time_ist || "20:00").slice(0, 5);
                  const isBusy = busyKey === `${d.id}:${dow}`;

                  return (
                    <div
                      key={dayLabel}
                      className={`rounded-xl border p-2.5 space-y-2 transition-colors duration-150 ${
                        working
                          ? "bg-mint-50/60 border-teal-200"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-navy-900">{dayLabel}</span>
                        <button
                          type="button"
                          disabled={!canEditSchedules || isBusy}
                          onClick={() =>
                            canEditSchedules &&
                            handleSaveScheduleDay(d.id, dow, !working, startVal, endVal)
                          }
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors duration-150 ${
                            canEditSchedules ? "cursor-pointer" : "cursor-default"
                          } ${
                            working
                              ? "bg-teal-600 border-teal-600 text-white"
                              : "bg-white border-slate-300 text-slate-600"
                          }`}
                        >
                          {isBusy ? "..." : working ? "On" : "Off"}
                        </button>
                      </div>

                      {working ? (
                        <div className="space-y-1 text-[11px] text-slate-700">
                          <p className="font-medium text-navy-900">
                            {formatTime24To12Ist(startVal)}
                          </p>
                          <p className="text-slate-500">
                            to {formatTime24To12Ist(endVal)}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500 pt-1">Off day</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Holidays & Blocked Slots */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4 shadow-sm">
        <div>
          <h3 className="text-sm font-bold text-navy-900">
            Clinic holidays and blocked time slots
          </h3>
          <p className="text-xs text-slate-500">
            Dates and slots listed here are blocked during booking and receptionist confirmation.
          </p>
        </div>

        {canEditSchedules && (
          <form
            onSubmit={handleAddException}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
          >
            <select
              value={exDentistId}
              onChange={(e) => setExDentistId(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white text-navy-900"
            >
              <option value="">Clinic-wide (all dentists)</option>
              {data.dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              min={data.todayIst}
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
            />
            <select
              value={exType}
              onChange={(e) => setExType(e.target.value as "holiday" | "blocked_slot")}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white text-navy-900"
            >
              <option value="holiday">Full day holiday</option>
              <option value="blocked_slot">Blocked time slot</option>
            </select>
            {exType === "blocked_slot" ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  value={exStart}
                  onChange={(e) => setExStart(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-2 py-2 text-xs"
                />
                <input
                  type="time"
                  value={exEnd}
                  onChange={(e) => setExEnd(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-2 py-2 text-xs"
                />
              </div>
            ) : (
              <input
                type="text"
                value={exReason}
                onChange={(e) => setExReason(e.target.value)}
                placeholder="Holiday label (e.g. Festival leave)"
                className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs lg:col-span-2"
              />
            )}
            {exType === "blocked_slot" && (
              <input
                type="text"
                value={exReason}
                onChange={(e) => setExReason(e.target.value)}
                placeholder="Block reason (optional)"
                className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            )}
            <button
              type="submit"
              disabled={busyKey === "add_exception"}
              className="min-h-[40px] px-4 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
            >
              {busyKey === "add_exception" ? "Saving..." : "Add holiday / block"}
            </button>
          </form>
        )}

        {upcomingExceptions.length === 0 ? (
          <AdminEmptyState
            icon={<Calendar className="w-5 h-5" />}
            title="No upcoming holidays or blocked slots"
            description="All regular weekly dentist working days are open for scheduling."
          />
        ) : (
          <div className="space-y-2">
            {upcomingExceptions.map((ex) => {
              const dentistName =
                ex.dentist_id
                  ? data.dentists.find((d) => d.id === ex.dentist_id)?.full_name || ex.dentist_id
                  : "All clinic";
              return (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-mint-50/50 border border-teal-200/80 px-3.5 py-2.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-navy-900">
                        {formatHumanIstDate(ex.exception_date)}
                      </strong>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          ex.exception_type === "holiday"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-amber-50 text-amber-900 border-amber-200"
                        }`}
                      >
                        {ex.exception_type === "holiday" ? "Holiday" : "Blocked slot"}
                      </span>
                      <span className="text-slate-600">{dentistName}</span>
                    </div>
                    <p className="text-slate-600">
                      {ex.start_time_ist
                        ? `${formatTime24To12Ist(ex.start_time_ist)} – ${formatTime24To12Ist(ex.end_time_ist)} IST`
                        : "Full day"}
                      {ex.reason ? ` · ${ex.reason}` : ""}
                    </p>
                  </div>
                  {canEditSchedules && (
                    <button
                      type="button"
                      disabled={busyKey === `del:${ex.id}`}
                      onClick={() => handleDeleteException(ex.id)}
                      aria-label="Remove schedule exception"
                      className="min-h-[36px] px-2.5 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {pastExceptions.length > 0 && (
          <p className="text-[11px] text-slate-400">
            {pastExceptions.length} past schedule exception{pastExceptions.length === 1 ? "" : "s"} archived automatically.
          </p>
        )}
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
  const [busyId, setBusyId] = useState<string | null>(null);

  const confirmedQueue = data.appointments
    .filter(
      (a) =>
        a.status === "CONFIRMED" ||
        (a.status === "COMPLETED" && a.confirmed_date === data.todayIst)
    )
    .sort((a, b) => (a.token_number ?? 999) - (b.token_number ?? 999));

  const currentToken = confirmedQueue.find(
    (a) => a.queue_status === "IN_CONSULTATION"
  );
  const nextPatient =
    confirmedQueue.find((a) => a.queue_status === "ARRIVED") ||
    confirmedQueue.find((a) => a.queue_status === "WAITING");

  const updateQueue = async (id: string, queueStatus: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/appointments/${id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "queue_update", queueStatus }),
      });
      const j = await res.json();
      if (!res.ok) return onNotify(j.error || "Failed to update queue state.", true);
      const label =
        QUEUE_STATUS_META[queueStatus as keyof typeof QUEUE_STATUS_META]?.label ||
        queueStatus;
      onNotify(`Queue status updated to ${label}.`);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-navy-900 text-white p-5 space-y-1">
          <p className="text-xs font-medium text-teal-300">
            In consultation now
          </p>
          <p className="text-lg sm:text-xl font-bold">
            {currentToken
              ? `Token #${currentToken.token_number} — ${currentToken.patient?.full_name}`
              : "No patient in chair"}
          </p>
        </div>
        <div className="rounded-2xl bg-mint-50 border border-teal-200 p-5 space-y-1">
          <p className="text-xs font-medium text-teal-800">
            Next patient up
          </p>
          <p className="text-lg sm:text-xl font-bold text-navy-900">
            {nextPatient
              ? `Token #${nextPatient.token_number} — ${nextPatient.patient?.full_name}`
              : "Queue clear"}
          </p>
        </div>
      </div>

      {confirmedQueue.length === 0 ? (
        <AdminEmptyState
          icon={<Clock className="w-5 h-5" />}
          title="No active tokens in queue"
          description="Confirmed appointments will appear here for check-in, arrival, and chair status updates."
        />
      ) : (
        <div className="space-y-2.5">
          {confirmedQueue.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-navy-900 text-white text-xs font-semibold">
                    Token #{a.token_number ?? "-"}
                  </span>
                  <span className="text-sm font-semibold text-navy-900">
                    {a.patient?.full_name}
                  </span>
                  <AppointmentStatusBadge status={a.status} queueStatus={a.queue_status} />
                </div>
                <p className="text-xs text-slate-600">
                  {formatShortIstDate(a.confirmed_date)} at{" "}
                  {formatTime24To12Ist(a.confirmed_time_ist)} IST ·{" "}
                  {a.assigned_dentist?.full_name || "Assigned dentist"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <PatientQuickContactLinks
                  mobileE164={a.patient?.mobile_e164}
                  patientName={a.patient?.full_name}
                  bookingRef={a.booking_ref}
                  compact
                />
                {(["WAITING", "ARRIVED", "IN_CONSULTATION", "COMPLETED"] as const).map(
                  (qState) => (
                    <button
                      key={qState}
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => updateQueue(a.id, qState)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                        a.queue_status === qState
                          ? "bg-navy-900 text-white border-navy-900 font-semibold"
                          : "bg-white text-navy-900 border-slate-200 hover:bg-mint-50"
                      }`}
                    >
                      {QUEUE_STATUS_META[qState].label}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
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
  const [revokeTarget, setRevokeTarget] = useState<{
    appointmentId: string;
    bookingRef: string;
  } | null>(null);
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
    setRevokeTarget(null);
    if (!res.ok) return onNotify(j.error || "Unable to revoke slip.", true);
    onNotify(`Confirmation slip and QR revoked for ${bookingRef}.`);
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
      `Issued slip revision (${j.document?.document_number || bookingRef}).`
    );
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              QR &amp; confirmation slip verification
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Enter booking ref (SC-...), QR code (SCQR-...), or paste a verification URL.
            </p>
          </div>
          <QrCode className="w-5 h-5 text-teal-700 shrink-0" />
        </div>

        <form onSubmit={(e) => handleLookup(e, false)} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Enter SC-2026-..., SCQR-..., or /verify-appointment/..."
              className="w-full min-h-[40px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-navy-900"
            />
          </div>
          <button
            type="submit"
            disabled={lookupBusy}
            className="min-h-[40px] px-4 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
          >
            {lookupBusy ? "Checking..." : "Verify record"}
          </button>
          <button
            type="button"
            disabled={lookupBusy}
            onClick={(e) => handleLookup(e, true)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mark reception verified</span>
          </button>
        </form>

        {lookupResult && (
          <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] overflow-x-auto text-navy-900">
            {JSON.stringify(lookupResult.payload, null, 2)}
          </pre>
        )}
      </div>

      {data.appointments.length === 0 ? (
        <AdminEmptyState
          icon={<FileDown className="w-5 h-5" />}
          title="No confirmation slips yet"
          description="Approved appointments generate A4 confirmation slips and unique QR verification codes here."
        />
      ) : (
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
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-navy-900">
                      {a.booking_ref}
                    </span>
                    <span className="font-semibold text-navy-900 text-sm">
                      {a.patient?.full_name}
                    </span>
                    <AppointmentStatusBadge status={a.status} />
                  </div>
                  <p className="text-slate-600">
                    QR code:{" "}
                    <strong className="font-mono">
                      {latestQr?.verification_code || "Issued upon confirmation"}
                    </strong>{" "}
                    · Latest document:{" "}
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
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700"
                    >
                      <FileDown className="w-4 h-4 text-teal-300" />
                      <span>Download PDF</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRegenerate(a.id, a.booking_ref)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 text-navy-900 font-semibold hover:bg-mint-50 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-teal-700" />
                      <span>Re-issue</span>
                    </button>
                    {latestDoc?.generation_status === "GENERATED" && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevokeTarget({ appointmentId: a.id, bookingRef: a.booking_ref })
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Revoke slip</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                    Slip available after confirmation
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmCancelDialog
        open={Boolean(revokeTarget)}
        title={`Revoke slip for ${revokeTarget?.bookingRef || ""}?`}
        description="The current confirmation slip QR token will stop validating immediately until a new revision is issued."
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => {
          if (revokeTarget) {
            void handleRevoke(revokeTarget.appointmentId, revokeTarget.bookingRef);
          }
        }}
        confirmLabel="Revoke slip"
      />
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
        onNotify("WhatsApp Cloud API not connected; message previews preserved.");
        return;
      }
      onNotify(
        `Reminder worker complete: ${j.sent} sent, ${j.failed} failed, ${j.cancelled} skipped.`
      );
      await onRefresh();
    } finally {
      setWorkerBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 text-xs ${
          isConnected
            ? "bg-mint-50 border-teal-200 text-teal-950"
            : "bg-amber-50 border-amber-200 text-amber-950"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="w-5 h-5 shrink-0 mt-0.5 text-teal-700" />
            <div>
              <p className="text-sm font-bold text-navy-900">
                WhatsApp Cloud API status:{" "}
                <span className={isConnected ? "text-teal-800" : "text-amber-900"}>
                  {isConnected ? "Connected" : "Preview mode (not connected)"}
                </span>
              </p>
              <p className="mt-0.5 leading-relaxed text-slate-700">
                {isConnected
                  ? "Official Meta Cloud API template messaging and PDF slip delivery are active. One reminder dispatches 60 minutes before confirmed IST slots."
                  : "Meta Business Platform credentials are not configured on this server. Confirmations and 60-minute IST reminders are logged below for manual follow-up."}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={workerBusy}
            onClick={handleRunReminderWorker}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700 shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-teal-300" />
            <span>{workerBusy ? "Checking..." : "Run 60-min reminder check"}</span>
          </button>
        </div>

        {!isConnected && waStatus?.missingEnv && waStatus.missingEnv.length > 0 && (
          <div className="rounded-xl bg-white/80 border border-amber-200 px-3 py-2 text-[11px]">
            <strong>Missing env variables:</strong>{" "}
            <span className="font-mono">{waStatus.missingEnv.join(", ")}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-navy-900">
            Notification &amp; 60-min reminder jobs ({data.notificationJobs.length})
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {data.notificationJobs.length === 0 ? (
              <AdminEmptyState
                icon={<MessageSquare className="w-5 h-5" />}
                title="No notification jobs queued"
                description="Confirm an opted-in appointment to generate confirmation and 60-minute IST reminder entries."
              />
            ) : (
              data.notificationJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-navy-900">
                    <span>{job.job_type.replaceAll("_", " ")}</span>
                    <div className="flex items-center gap-1.5">
                      {job.pdf_attached && (
                        <span className="px-2 py-0.5 rounded-full bg-mint-100 text-teal-900 border border-teal-200 text-[11px]">
                          PDF attached
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px]">
                        {job.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-slate-700 whitespace-pre-line">{job.payload_preview}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 font-mono">
                    <span>Scheduled: {new Date(job.scheduled_for).toLocaleString()}</span>
                    {job.template_name && <span>Template: {job.template_name}</span>}
                  </div>
                  {job.last_error && (
                    <p className="text-[11px] text-rose-700 font-medium">{job.last_error}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-navy-900">
            Delivery &amp; webhook logs ({data.notificationLogs.length})
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {data.notificationLogs.length === 0 ? (
              <AdminEmptyState
                icon={<Send className="w-5 h-5" />}
                title="No delivery logs yet"
                description="Outbound dispatches and webhook delivery confirmations will appear here."
              />
            ) : (
              data.notificationLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-navy-900">
                    <span>
                      {log.recipient_masked} · {log.event_direction || "Outbound"}
                    </span>
                    <span className="text-teal-700">{log.delivery_status}</span>
                  </div>
                  <p className="text-slate-600">{log.payload_summary}</p>
                  {log.error_detail && (
                    <p className="text-[11px] text-rose-700 font-medium">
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
  const [followDate, setFollowDate] = useState(data.todayIst);
  const [followTime, setFollowTime] = useState("10:30");
  const [reason, setReason] = useState("Routine post-visit recovery & comfort check-in");
  const [customMessage, setCustomMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<{
    id: string;
    date: string;
    time: string;
  } | null>(null);
  const [cancelFollowUpId, setCancelFollowUpId] = useState<string | null>(null);

  const selectedAppt = completedAppts.find((a) => a.id === selectedApptId);
  const selectedConsent = Boolean(
    selectedAppt?.consent_records?.[0]?.post_visit_followup_consent
  );

  const suggestSevenDaysLater = () => {
    const base = selectedAppt?.confirmed_date || data.todayIst;
    const dt = new Date(`${base}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + 7);
    const candidate = dt.toISOString().slice(0, 10);
    const safeIso = candidate < data.todayIst ? data.todayIst : candidate;
    setFollowDate(safeIso);
    const tpl =
      FOLLOW_UP_TEMPLATES.find((t) => t.id === templateId) || FOLLOW_UP_TEMPLATES[0];
    setCustomMessage(
      tpl.buildText(
        selectedAppt?.patient?.full_name || "Patient",
        selectedAppt?.assigned_dentist?.full_name || "Clinic Dentist",
        safeIso,
        data.clinicConfig?.clinic_name || "SmileCraft Dental Studio"
      )
    );
  };

  const handleSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedApptId) {
      return onNotify("Please select a Completed appointment first.", true);
    }
    if (followDate < data.todayIst) {
      return onNotify("Follow-up date cannot be in the past.", true);
    }
    setBusy(true);
    try {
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
          ? "Post-visit follow-up scheduled."
          : "Post-visit follow-up saved in preview mode."
      );
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCancelFollowUp = async (followUpId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", followUpId }),
      });
      setCancelFollowUpId(null);
      if (!res.ok) return onNotify("Failed to cancel follow-up.", true);
      onNotify("Follow-up cancelled.");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCommitReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    if (rescheduleTarget.date < data.todayIst) {
      return onNotify("Follow-up date cannot be in the past.", true);
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          followUpId: rescheduleTarget.id,
          scheduledDate: rescheduleTarget.date,
          scheduledTimeIst: rescheduleTarget.time,
        }),
      });
      const j = await res.json();
      if (!res.ok) return onNotify(j.error || "Failed to reschedule follow-up.", true);
      onNotify(`Follow-up rescheduled to ${formatShortIstDate(rescheduleTarget.date)}.`);
      setRescheduleTarget(null);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-mint-50 border border-teal-200 p-4 text-xs text-navy-900 flex items-start gap-2.5">
        <CalendarClock className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <span>
          <strong>Admin-controlled follow-ups:</strong> Follow-ups are only scheduled after a visit is marked Completed and separate patient post-visit consent is opted in.
        </span>
      </div>

      <form
        onSubmit={handleSchedule}
        className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs shadow-sm"
      >
        <h2 className="text-base font-bold text-navy-900">
          Schedule post-visit follow-up
        </h2>

        {completedAppts.length === 0 ? (
          <AdminEmptyState
            icon={<CalendarClock className="w-5 h-5" />}
            title="No completed visits yet"
            description="Mark a confirmed appointment as Completed before scheduling a post-visit follow-up."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Completed appointment *
                </label>
                <select
                  value={selectedApptId}
                  onChange={(e) => setSelectedApptId(e.target.value)}
                  required
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {completedAppts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.booking_ref} — {a.patient?.full_name} ({a.confirmed_date || a.requested_date})
                    </option>
                  ))}
                </select>
                <p
                  className={`mt-1 font-medium ${
                    selectedConsent ? "text-teal-700" : "text-rose-700"
                  }`}
                >
                  {selectedConsent
                    ? "Post-visit follow-up consent: Opted in"
                    : "Post-visit follow-up consent: Opted out (blocked)"}
                </p>
              </div>

              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Approved template *
                </label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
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
                <label className="block font-medium text-navy-900 mb-1">
                  Follow-up date (IST) *
                </label>
                <input
                  type="date"
                  required
                  min={data.todayIst}
                  value={followDate}
                  onChange={(e) => setFollowDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Time (IST) *
                </label>
                <input
                  type="time"
                  required
                  value={followTime}
                  onChange={(e) => setFollowTime(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="button"
                onClick={suggestSevenDaysLater}
                className="min-h-[40px] px-3.5 rounded-xl border border-teal-200 bg-mint-50 text-teal-900 font-semibold hover:bg-mint-100 cursor-pointer"
              >
                Suggest +7 days &amp; preview
              </button>
            </div>

            <div>
              <label className="block font-medium text-navy-900 mb-1">
                Follow-up purpose *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-medium text-navy-900 mb-1">
                Message preview
              </label>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Click Suggest +7 days or review message..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedConsent || busy}
              className="min-h-[42px] px-5 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Scheduling..." : "Schedule follow-up"}
            </button>
          </>
        )}
      </form>

      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-navy-900">
          Scheduled follow-ups ({data.followUps.length})
        </h3>
        {data.followUps.length === 0 ? (
          <AdminEmptyState
            icon={<Calendar className="w-5 h-5" />}
            title="No follow-ups scheduled"
            description="Scheduled post-visit check-in reminders appear here."
          />
        ) : (
          data.followUps.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <p className="font-semibold text-navy-900 text-sm">
                  {formatHumanIstDate(f.scheduled_date)} at{" "}
                  {formatTime24To12Ist(f.scheduled_time_ist)} IST{" "}
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-mint-50 border border-teal-200 text-teal-900 text-[11px]">
                    {f.status}
                  </span>
                </p>
                <p className="text-slate-600">{f.follow_up_reason}</p>
                {f.message_preview && (
                  <p className="text-[11px] text-slate-500">{f.message_preview}</p>
                )}
              </div>
              {f.status === "SCHEDULED" && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRescheduleTarget({
                        id: f.id,
                        date: f.scheduled_date >= data.todayIst ? f.scheduled_date : data.todayIst,
                        time: f.scheduled_time_ist.slice(0, 5),
                      })
                    }
                    className="min-h-[36px] px-3 rounded-xl border border-slate-200 font-semibold text-navy-900 hover:bg-mint-50 cursor-pointer"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelFollowUpId(f.id)}
                    className="min-h-[36px] px-3 rounded-xl bg-rose-50 border border-rose-200 font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Reschedule Follow-Up Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule follow-up"
        >
          <form
            onSubmit={handleCommitReschedule}
            className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 p-5 space-y-4 text-xs shadow-xl"
          >
            <h3 className="text-base font-bold text-navy-900">Reschedule follow-up</h3>
            <div>
              <label className="block font-medium text-navy-900 mb-1">New date (IST)</label>
              <input
                type="date"
                required
                min={data.todayIst}
                value={rescheduleTarget.date}
                onChange={(e) =>
                  setRescheduleTarget({ ...rescheduleTarget, date: e.target.value })
                }
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-navy-900 mb-1">Time (IST)</label>
              <input
                type="time"
                required
                value={rescheduleTarget.time}
                onChange={(e) =>
                  setRescheduleTarget({ ...rescheduleTarget, time: e.target.value })
                }
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 font-medium cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[38px] px-4 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Save new date
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmCancelDialog
        open={Boolean(cancelFollowUpId)}
        title="Cancel scheduled follow-up?"
        description="This cancels the follow-up message and any linked pending reminder job."
        busy={busy}
        onClose={() => setCancelFollowUpId(null)}
        onConfirm={() => {
          if (cancelFollowUpId) void handleCancelFollowUp(cancelFollowUpId);
        }}
        confirmLabel="Cancel follow-up"
      />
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
  const [clinicName, setClinicName] = useState(
    cfg?.clinic_name || "SmileCraft Dental Studio"
  );
  const [tagline, setTagline] = useState(
    cfg?.tagline || "Gentle dental care in Hyderabad."
  );
  const [slotMinutes, setSlotMinutes] = useState(
    String(cfg?.default_slot_minutes ?? 30)
  );
  const [followUpEnabled, setFollowUpEnabled] = useState(
    cfg?.follow_up_enabled ?? true
  );

  const [phone, setPhone] = useState(cfg?.contact_phone || "");
  const [whatsapp, setWhatsapp] = useState(cfg?.whatsapp_number || "");
  const [email, setEmail] = useState(cfg?.contact_email || "");
  const [address1, setAddress1] = useState(cfg?.address_line1 || "");
  const [address2, setAddress2] = useState(cfg?.address_line2 || "");

  const [hours, setHours] = useState<ClinicOpeningHourRow[]>(
    Array.isArray(cfg?.opening_hours) && cfg.opening_hours.length > 0
      ? cfg.opening_hours
      : DEFAULT_HOURS
  );

  const [consultFee, setConsultFee] = useState(
    cfg?.configured_consultation_fee !== null &&
      cfg?.configured_consultation_fee !== undefined
      ? String(cfg.configured_consultation_fee)
      : ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!cfg) return;
    setClinicName(cfg.clinic_name || "SmileCraft Dental Studio");
    setTagline(cfg.tagline || "Gentle dental care in Hyderabad.");
    setSlotMinutes(String(cfg.default_slot_minutes ?? 30));
    setFollowUpEnabled(cfg.follow_up_enabled ?? true);
    setPhone(cfg.contact_phone || "");
    setWhatsapp(cfg.whatsapp_number || "");
    setEmail(cfg.contact_email || "");
    setAddress1(cfg.address_line1 || "");
    setAddress2(cfg.address_line2 || "");
    setHours(
      Array.isArray(cfg.opening_hours) && cfg.opening_hours.length > 0
        ? cfg.opening_hours
        : DEFAULT_HOURS
    );
    setConsultFee(
      cfg.configured_consultation_fee !== null &&
        cfg.configured_consultation_fee !== undefined
        ? String(cfg.configured_consultation_fee)
        : ""
    );
  }, [cfg]);

  const canEdit = ["owner", "administrator"].includes(data.staff.role);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName,
          tagline,
          defaultSlotMinutes: Number(slotMinutes || 30),
          followUpEnabled,
          contactPhone: phone || null,
          whatsappNumber: whatsapp || null,
          contactEmail: email || null,
          addressLine1: address1 || null,
          addressLine2: address2 || null,
          openingHours: hours.filter((h) => h.day.trim() && h.time.trim()),
          configuredConsultationFee:
            consultFee.trim() !== "" ? Number(consultFee) : null,
        }),
      });
      const j = await res.json();
      if (!res.ok) return onNotify(j.error || "Failed to update settings.", true);
      onNotify("Clinic settings saved.");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 max-w-3xl text-xs">
      {/* Group 1: Clinic */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-bold text-navy-900">Clinic profile</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-navy-900 mb-1">Clinic name</label>
            <input
              disabled={!canEdit}
              required
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-medium text-navy-900 mb-1">
              Default slot duration (minutes)
            </label>
            <select
              disabled={!canEdit}
              value={slotMinutes}
              onChange={(e) => setSlotMinutes(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 bg-white text-navy-900 disabled:bg-slate-50"
            >
              <option value="15">15 minutes</option>
              <option value="20">20 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-navy-900 mb-1">Tagline</label>
            <input
              disabled={!canEdit}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-navy-900 cursor-pointer">
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={followUpEnabled}
              onChange={(e) => setFollowUpEnabled(e.target.checked)}
            />
            <span>Allow staff-scheduled post-visit follow-up messages for opted-in patients</span>
          </label>
        </div>
      </section>

      {/* Group 2: Contact */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-bold text-navy-900">Contact &amp; address</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-navy-900 mb-1">Contact phone</label>
            <input
              disabled={!canEdit}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Pending verification"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-medium text-navy-900 mb-1">WhatsApp number</label>
            <input
              disabled={!canEdit}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Pending WhatsApp Business setup"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-navy-900 mb-1">Clinic email</label>
            <input
              disabled={!canEdit}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Pending verification"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-medium text-navy-900 mb-1">Address line 1</label>
            <input
              disabled={!canEdit}
              value={address1}
              onChange={(e) => setAddress1(e.target.value)}
              placeholder="Clinic street address"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-medium text-navy-900 mb-1">Address line 2</label>
            <input
              disabled={!canEdit}
              value={address2}
              onChange={(e) => setAddress2(e.target.value)}
              placeholder="Hyderabad, Telangana"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
            />
          </div>
        </div>
      </section>

      {/* Group 3: Hours */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-navy-900">Opening hours (IST)</h2>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() =>
                setHours((prev) => [
                  ...prev,
                  { day: "Holiday / Special", time: "By appointment", closed: false },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-navy-900 hover:bg-mint-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add row</span>
            </button>
          )}
        </div>
        <div className="space-y-2">
          {hours.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                disabled={!canEdit}
                value={row.day}
                onChange={(e) =>
                  setHours((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, day: e.target.value } : r))
                  )
                }
                placeholder="Days (e.g. Monday – Saturday)"
                className="sm:col-span-5 min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 text-navy-900 disabled:bg-slate-50"
              />
              <input
                disabled={!canEdit}
                value={row.time}
                onChange={(e) =>
                  setHours((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, time: e.target.value } : r))
                  )
                }
                placeholder="Hours (e.g. 9:30 AM – 8:00 PM IST)"
                className="sm:col-span-5 min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 text-navy-900 disabled:bg-slate-50"
              />
              <label className="sm:col-span-2 flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <input
                    disabled={!canEdit}
                    type="checkbox"
                    checked={Boolean(row.closed)}
                    onChange={(e) =>
                      setHours((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, closed: e.target.checked } : r))
                      )
                    }
                  />
                  <span>Closed</span>
                </span>
                {canEdit && hours.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove hour row"
                    onClick={() => setHours((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* Group 4: Fees */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center gap-2">
          <IndianRupee className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-bold text-navy-900">Consultation fees</h2>
        </div>
        <div className="max-w-xs">
          <label className="block font-medium text-navy-900 mb-1">
            Configured consultation fee (₹, pay at clinic)
          </label>
          <input
            disabled={!canEdit}
            type="number"
            min={0}
            step="0.01"
            value={consultFee}
            onChange={(e) => setConsultFee(e.target.value)}
            placeholder="Leave blank if entered per visit"
            className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-navy-900 disabled:bg-slate-50"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            All payments are collected at clinic reception (Cash, UPI, or Card). Online checkout is not active.
          </p>
        </div>
      </section>

      {canEdit ? (
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] inline-flex items-center gap-2 px-6 rounded-xl bg-navy-900 text-white font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors duration-150 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{saving ? "Saving settings..." : "Save clinic settings"}</span>
        </button>
      ) : (
        <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-amber-900 font-medium">
          Only Owner or Administrator accounts can update clinic settings.
        </p>
      )}
    </form>
  );
}
