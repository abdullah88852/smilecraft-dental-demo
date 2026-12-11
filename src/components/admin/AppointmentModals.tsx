"use client";

import { useState, useEffect, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  Ban,
  CalendarClock,
  Phone,
  Mail,
  UserRound,
  Stethoscope,
  Calendar,
  Clock,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import type {
  AdminAppointment,
  AdminAppointmentStatus,
  AdminDentist,
} from "@/data/adminMockData";
import { BASE_TIME_SLOTS } from "@/data/bookingMockData";
import { formatDateHuman } from "@/lib/availability";
import { AppointmentStatusBadge } from "./StatusBadge";

interface ViewModalProps {
  appointment: AdminAppointment | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: AdminAppointmentStatus) => void;
  onOpenReschedule: (appt: AdminAppointment) => void;
}

export function ViewAppointmentModal({
  appointment,
  onClose,
  onUpdateStatus,
  onOpenReschedule,
}: ViewModalProps) {
  return (
    <AnimatePresence>
      {appointment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-appt-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-navy-900">
                    {appointment.id}
                  </span>
                  <AppointmentStatusBadge status={appointment.status} />
                </div>
                <h3
                  id="view-appt-title"
                  className="text-xl font-extrabold text-navy-900 mt-2"
                >
                  {appointment.patientName}
                </h3>
                <p className="text-xs text-slate-500">
                  Source: {appointment.source} • Fictional Demo Record
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close appointment details"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Phone
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="font-bold text-navy-900">{appointment.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="font-bold text-navy-900 break-all">
                    {appointment.email || "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <UserRound
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Dentist</p>
                  <p className="font-bold text-navy-900">
                    {appointment.dentistName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Stethoscope
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Treatment</p>
                  <p className="font-bold text-navy-900">
                    {appointment.treatmentName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="font-bold text-navy-900">
                    {formatDateHuman(appointment.dateIso)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Time</p>
                  <p className="font-bold text-navy-900">
                    {appointment.timeSlot}
                  </p>
                </div>
              </div>

              {(appointment.age !== undefined || appointment.gender) && (
                <div className="flex items-start gap-2.5 sm:col-span-2 pt-2 border-t border-slate-200/70">
                  <UserRound
                    className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-slate-500">
                      Patient Demographics &amp; Payment
                    </p>
                    <p className="font-bold text-navy-900 text-xs sm:text-sm">
                      {appointment.age !== undefined
                        ? `Age ${appointment.age}`
                        : "Age N/A"}
                      {appointment.gender ? ` • ${appointment.gender}` : ""}
                      {appointment.paymentMode
                        ? ` • ${appointment.paymentMode}`
                        : " • Pay at Clinic"}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {appointment.requiresReceptionVerification && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Minor Patient (&lt;18) – Reception Verification Required</span>
                </div>
                {appointment.guardianName && (
                  <p>
                    <strong>Guardian:</strong> {appointment.guardianName}
                  </p>
                )}
              </div>
            )}

            {(appointment.appointmentUpdatesConsent !== undefined ||
              appointment.followUpConsent !== undefined) && (
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-navy-900">
                  <MessageSquare className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Communication Consent</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      appointment.appointmentUpdatesConsent
                        ? "bg-teal-50 text-teal-800 border-teal-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    WhatsApp Updates:{" "}
                    {appointment.appointmentUpdatesConsent ? "Consented" : "No"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      appointment.followUpConsent
                        ? "bg-teal-50 text-teal-800 border-teal-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    Post-Visit Follow-Ups:{" "}
                    {appointment.followUpConsent ? "Opted In" : "Opted Out"}
                  </span>
                </div>
                {appointment.consentRecordedAtIso && (
                  <p className="text-[11px] text-slate-500">
                    Recorded: {new Date(appointment.consentRecordedAtIso).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {appointment.notes && (
              <div className="rounded-xl bg-teal-50/60 border border-teal-100 px-3.5 py-2.5 text-xs text-teal-950">
                <span className="font-bold">Notes: </span>
                {appointment.notes}
              </div>
            )}

            {/* Quick Status & Reschedule Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {appointment.status !== "Confirmed" && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(appointment.id, "Confirmed");
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
              )}

              {appointment.status !== "Completed" &&
                appointment.status !== "Cancelled" &&
                appointment.status !== "Rejected" && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStatus(appointment.id, "Completed");
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 text-xs font-bold hover:bg-sky-100 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Completed</span>
                  </button>
                )}

              {appointment.status !== "Rejected" && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(appointment.id, "Rejected");
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              )}

              {appointment.status !== "Cancelled" && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(appointment.id, "Cancelled");
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = appointment;
                  onClose();
                  onOpenReschedule(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5 text-teal-300" />
                <span>Reschedule</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface RescheduleModalProps {
  appointment: AdminAppointment | null;
  dentists: AdminDentist[];
  onClose: () => void;
  onSave: (
    id: string,
    dateIso: string,
    timeSlot: string,
    dentistId?: string
  ) => void;
}

export function RescheduleAppointmentModal({
  appointment,
  dentists,
  onClose,
  onSave,
}: RescheduleModalProps) {
  const [dateIso, setDateIso] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [dentistId, setDentistId] = useState("");

  useEffect(() => {
    if (appointment) {
      setDateIso(appointment.dateIso);
      const validSlot = BASE_TIME_SLOTS.some(
        (s) => s.time === appointment.timeSlot
      )
        ? appointment.timeSlot
        : (BASE_TIME_SLOTS[0]?.time ?? "10:00 AM");
      setTimeSlot(validSlot);
      const validDentist =
        appointment.dentistId === "any" ||
        dentists.some((d) => d.id === appointment.dentistId)
          ? appointment.dentistId
          : (dentists[0]?.id ?? "any");
      setDentistId(validDentist);
    }
  }, [appointment, dentists]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!appointment || !dateIso || !timeSlot) return;
    onSave(appointment.id, dateIso, timeSlot, dentistId);
    onClose();
  };

  return (
    <AnimatePresence>
      {appointment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.form
            role="dialog"
            aria-modal="true"
            aria-labelledby="reschedule-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Reschedule Demo Record
                </span>
                <h3
                  id="reschedule-title"
                  className="text-xl font-extrabold text-navy-900 mt-0.5"
                >
                  {appointment.patientName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {appointment.id}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close reschedule modal"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="reschedule-date"
                  className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
                >
                  New Date
                </label>
                <input
                  id="reschedule-date"
                  type="date"
                  required
                  value={dateIso}
                  onChange={(e) => setDateIso(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="reschedule-time"
                  className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
                >
                  New Time Slot
                </label>
                <select
                  id="reschedule-time"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                >
                  {BASE_TIME_SLOTS.map((s) => (
                    <option key={s.time} value={s.time}>
                      {s.time}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reschedule-dentist"
                  className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
                >
                  Assigned Dentist (Demo)
                </label>
                <select
                  id="reschedule-dentist"
                  value={dentistId}
                  onChange={(e) => setDentistId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                >
                  <option value="any">Any Available Dentist</option>
                  {dentists.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.specialisation}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-navy-900 text-white text-sm font-bold hover:bg-teal-700 cursor-pointer"
              >
                Save & Confirm
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
