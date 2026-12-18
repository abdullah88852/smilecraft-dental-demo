"use client";

import { useMemo, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CalendarCheck, CheckCircle2, Clock, Loader2, X } from "lucide-react";
import type { AdminDashboardSnapshot } from "./adminTypes";
import {
  evaluateSlotAvailability,
  findInitialValidBookingSlot,
  isDentistWorkingOnDate,
  listSlotsForDentistDate,
} from "@/lib/appointments/availability";
import { formatHumanIstDate } from "./adminUiHelpers";
import { formatTime24To12Ist } from "@/lib/timezone/ist";

export function WalkInModal({
  open,
  data,
  onClose,
  onRefresh,
  onNotify,
}: {
  open: boolean;
  data: AdminDashboardSnapshot;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const initialSlot = useMemo(
    () =>
      findInitialValidBookingSlot({
        dentists: data.dentists,
        preferredDateIso: data.todayIst,
        schedules: data.schedules,
        exceptions: data.exceptions,
        appointments: data.appointments,
        todayIst: data.todayIst,
      }),
    [data.dentists, data.todayIst, data.schedules, data.exceptions, data.appointments]
  );

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianVerified, setGuardianVerified] = useState(false);

  const [confirmNow, setConfirmNow] = useState(true);
  const [dentistId, setDentistId] = useState(initialSlot.dentistId);
  const [dateIso, setDateIso] = useState(initialSlot.dateIso);
  const [timeStr, setTimeStr] = useState(initialSlot.timeHHMM);
  const [waitMinutes, setWaitMinutes] = useState("10");
  const [markArrived, setMarkArrived] = useState(true);
  const [notes, setNotes] = useState("Walk-in visit");
  const [waConsent, setWaConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();

  const activeDentist = data.dentists.find((d) => d.id === dentistId);
  const slotOptions = useMemo(() => {
    if (!dentistId || !dateIso) return [];
    return listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId,
      dateIso,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
  }, [data.dentists, data.schedules, data.exceptions, data.appointments, data.todayIst, dentistId, dateIso]);

  const slotCheck = useMemo(() => {
    if (!confirmNow) {
      return isDentistWorkingOnDate({
        dentist: activeDentist,
        dateIso,
        schedules: data.schedules,
        exceptions: data.exceptions,
        todayIst: data.todayIst,
      });
    }
    const res = evaluateSlotAvailability({
      dentist: activeDentist,
      dentistId,
      dateIso,
      timeStr,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
    return { available: res.ok, reason: res.ok ? undefined : res.reason };
  }, [confirmNow, activeDentist, dentistId, dateIso, timeStr, data.schedules, data.exceptions, data.appointments, data.todayIst]);

  if (!open) return null;

  const isMinor = age.trim() !== "" && Number(age) < 18;

  const handleDentistChange = (nextDentistId: string) => {
    setDentistId(nextDentistId);
    const nextSlots = listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId: nextDentistId,
      dateIso,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
    const firstOpen = nextSlots.find((s) => s.available);
    if (firstOpen) {
      setTimeStr(firstOpen.timeHHMM);
    }
  };

  const handleDateChange = (nextDate: string) => {
    setDateIso(nextDate);
    if (!dentistId) return;
    const nextSlots = listSlotsForDentistDate({
      dentists: data.dentists,
      dentistId,
      dateIso: nextDate,
      schedules: data.schedules,
      exceptions: data.exceptions,
      appointments: data.appointments,
      todayIst: data.todayIst,
    });
    const firstOpen = nextSlots.find((s) => s.available);
    if (firstOpen) {
      setTimeStr(firstOpen.timeHHMM);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !slotCheck.available) return;
    setFormError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/appointments/walk-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          email: email.trim(),
          age: age.trim() ? Number(age.trim()) : null,
          gender: gender || null,
          guardianName: isMinor ? guardianName.trim() : "",
          guardianVerified: isMinor ? guardianVerified : false,
          confirmNow,
          assignedDentistId: dentistId,
          dateIso,
          timeStr,
          estimatedWaitMinutes: Number(waitMinutes || 10),
          markArrived: dateIso === data.todayIst ? markArrived : false,
          adminNotes: notes.trim(),
          whatsappUpdatesConsent: waConsent,
          followUpConsent: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Unable to create walk-in appointment.");
        onNotify(json.error || "Unable to create walk-in appointment.", true);
        return;
      }

      const tokenNote = json.appointment?.token_number
        ? ` · Token #${json.appointment.token_number}`
        : "";
      onNotify(`Walk-in saved (${json.appointment?.booking_ref || "Created"}${tokenNote}).`);
      setFullName("");
      setMobileNumber("");
      setEmail("");
      setAge("");
      setGender("");
      setGuardianName("");
      setGuardianVerified(false);
      await onRefresh();
      onClose();
    } catch {
      setFormError("Network error while saving walk-in booking.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-navy-950/45 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="New walk-in appointment"
    >
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white w-full sm:max-w-lg h-full flex flex-col border-l border-slate-200 shadow-2xl"
      >
        {/* Sticky Top */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              New walk-in appointment
            </h2>
            <p className="text-xs text-slate-500">
              Book and optionally confirm an in-clinic patient directly into today&apos;s schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close walk-in form"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0 transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
            {/* Patient fields */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-semibold text-navy-900">Patient details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Full name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Patient full name"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Mobile number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Age (optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={115}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Years"
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Gender (optional)
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900"
                  >
                    <option value="">Not recorded</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="patient@example.com"
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900"
                  />
                </div>
              </div>

              {isMinor && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Parent or guardian full name *"
                    className="w-full min-h-[40px] rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs text-navy-900"
                  />
                  <label className="flex items-center gap-2 text-xs text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianVerified}
                      onChange={(e) => setGuardianVerified(e.target.checked)}
                    />
                    <span>Guardian present and verified at desk</span>
                  </label>
                </div>
              )}
            </section>

            {/* Schedule selection */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-navy-900">Dentist and slot</p>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmNow}
                    onChange={(e) => setConfirmNow(e.target.checked)}
                  />
                  <span>Confirm and issue token now</span>
                </label>
              </div>

              <div>
                <label className="block font-medium text-navy-900 mb-1">
                  Dentist *
                </label>
                <select
                  required
                  value={dentistId}
                  onChange={(e) => handleDentistChange(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900"
                >
                  {data.dentists.map((d) => {
                    const dayStatus = dateIso
                      ? isDentistWorkingOnDate({
                          dentist: d,
                          dateIso,
                          schedules: data.schedules,
                          exceptions: data.exceptions,
                          todayIst: data.todayIst,
                        })
                      : { available: d.is_active };
                    return (
                      <option key={d.id} value={d.id} disabled={!d.is_active}>
                        {d.full_name} — {d.specialisation}
                        {!d.is_active
                          ? " (Inactive)"
                          : !dayStatus.available && dayStatus.reason
                            ? ` (${dayStatus.reason})`
                            : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-900 mb-1">
                    Date (IST) *
                  </label>
                  <input
                    type="date"
                    required
                    min={data.todayIst}
                    value={dateIso}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                  />
                </div>
                {confirmNow && (
                  <div>
                    <label className="block font-medium text-navy-900 mb-1">
                      Time (IST) *
                    </label>
                    <input
                      type="time"
                      required
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                    />
                  </div>
                )}
              </div>

              {confirmNow && slotOptions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-teal-700" />
                    <span>Available slots ({formatHumanIstDate(dateIso)})</span>
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {slotOptions.map((slot) => (
                      <button
                        key={slot.timeHHMM}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason || "Available"}
                        onClick={() => setTimeStr(slot.timeHHMM)}
                        className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors duration-150 ${
                          !slot.available
                            ? "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"
                            : timeStr === slot.timeHHMM
                              ? "bg-teal-600 border-teal-600 text-white cursor-pointer"
                              : "bg-mint-50/60 border-teal-200 text-navy-900 hover:bg-mint-100 cursor-pointer"
                        }`}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!slotCheck.available && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 flex items-start gap-2 text-xs text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{slotCheck.reason}</span>
                </div>
              )}

              {confirmNow && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-navy-900 mb-1">
                      Estimated wait (mins)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={240}
                      value={waitMinutes}
                      onChange={(e) => setWaitMinutes(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                    />
                  </div>
                  {dateIso === data.todayIst && (
                    <label className="flex items-center gap-2 pt-5 text-xs font-medium text-navy-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markArrived}
                        onChange={(e) => setMarkArrived(e.target.checked)}
                      />
                      <span>Mark patient arrived now</span>
                    </label>
                  )}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reception note (optional)"
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                />
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waConsent}
                    onChange={(e) => setWaConsent(e.target.checked)}
                  />
                  <span>Patient opted in to WhatsApp appointment updates</span>
                </label>
              </div>
            </section>

            {/* Summary before saving */}
            <section className="rounded-xl border border-teal-200 bg-mint-50/70 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-teal-900">
                <CheckCircle2 className="w-4 h-4 text-teal-700" />
                <span>Booking summary</span>
              </div>
              <p className="text-navy-900">
                <strong>{fullName.trim() || "Walk-in patient"}</strong> with{" "}
                <strong>{activeDentist?.full_name || "Selected dentist"}</strong> on{" "}
                <strong>{formatHumanIstDate(dateIso)}</strong>
                {confirmNow && timeStr ? ` at ${formatTime24To12Ist(timeStr)} IST` : " (pending confirmation)"}
                {" · "}Pay at clinic
              </p>
            </section>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-800"
              >
                {formError}
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="sticky bottom-0 bg-white border-t border-slate-200 px-5 py-3.5 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !slotCheck.available || !fullName.trim() || !mobileNumber.trim()}
              className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 transition-colors duration-150 cursor-pointer"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving walk-in...</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="w-4 h-4 text-teal-300" />
                  <span>{confirmNow ? "Confirm walk-in and assign token" : "Save walk-in request"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
