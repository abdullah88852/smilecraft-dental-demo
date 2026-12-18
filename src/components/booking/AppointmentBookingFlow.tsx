"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import {
  DentistCardSkeletonGrid,
  TimeSlotSkeletonGrid,
} from "@/components/ui/SkeletonLoaders";
import {
  ANY_DENTIST_OPTION,
  BOOKING_DENTISTS,
  type PatientDetails,
} from "@/data/bookingMockData";
import { TREATMENTS } from "@/data/clinicData";
import {
  formatDateHuman,
  getTimeSlotsForDate,
  parseDateIso,
} from "@/lib/availability";
import { downloadAppointmentIcs } from "@/lib/calendar/ics";
import { DentistSelector } from "./DentistSelector";
import { DatePicker } from "./DatePicker";
import {
  PatientDetailsForm,
  normalizeIndianMobile,
  validatePatientDetails,
  type PatientFieldErrors,
} from "./PatientDetailsForm";

const INITIAL_PATIENT: PatientDetails = {
  fullName: "",
  mobileNumber: "",
  email: "",
  appointmentUpdatesConsent: false,
  followUpConsent: false,
};

interface AppointmentBookingFlowProps {
  initialDentistId?: string | null;
  initialTreatmentId?: string | null;
  onCloseModal?: () => void;
}

interface SubmittedReceipt {
  reference: string;
  dentistName: string;
  treatmentName: string;
  requestedDateIso: string;
  requestedTimeSlot: string;
  patientName: string;
  phone: string;
  whatsappUpdatesConsent: boolean;
  followUpConsent: boolean;
  consentRecordedAtIso: string;
  requiresReceptionVerification: boolean;
  trackingToken?: string | null;
  trackingPath?: string;
}

const STEPS = [
  { num: 1, title: "Date & Slot" },
  { num: 2, title: "Your Details" },
  { num: 3, title: "Summary" },
] as const;

function resolveTreatmentSelection(id?: string | null): string {
  if (!id) return TREATMENTS[0].id;
  const direct = TREATMENTS.find((t) => t.id === id);
  if (direct) return direct.id;
  return TREATMENTS[0].id;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === "undefined") return false;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

export function AppointmentBookingFlow({
  initialDentistId = "any",
  initialTreatmentId = null,
  onCloseModal,
}: AppointmentBookingFlowProps) {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string>(() =>
    resolveTreatmentSelection(initialTreatmentId)
  );
  const [preferredDentistId, setPreferredDentistId] = useState<string>(
    initialDentistId || ANY_DENTIST_OPTION.id
  );
  const [dentistsList, setDentistsList] = useState(BOOKING_DENTISTS);
  const [loadingDentists, setLoadingDentists] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [holidayDates, setHolidayDates] = useState<string[]>([]);
  const [requestedDateIso, setRequestedDateIso] = useState<string | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [patient, setPatient] = useState<PatientDetails>(INITIAL_PATIENT);
  const [errors, setErrors] = useState<
    PatientFieldErrors & { date?: string; slot?: string; summary?: string }
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<SubmittedReceipt | null>(null);
  const submitLockRef = useRef(false);
  const slotTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (initialDentistId) {
      setPreferredDentistId(initialDentistId);
    }
  }, [initialDentistId]);

  useEffect(() => {
    if (initialTreatmentId) {
      setSelectedTreatmentId(resolveTreatmentSelection(initialTreatmentId));
    }
  }, [initialTreatmentId]);

  useEffect(() => {
    let active = true;
    fetch("/api/public/booking-options")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (
          !active ||
          !payload ||
          !Array.isArray(payload.dentists) ||
          payload.dentists.length === 0
        ) {
          return;
        }
        const hydrated = payload.dentists.map(
          (d: {
            id: string;
            full_name: string;
            specialisation: string;
            photo_url?: string | null;
            bio?: string;
            languages?: string[];
            unavailableWeekdays?: number[];
          }) => {
            const fallback =
              BOOKING_DENTISTS.find((b) => b.id === d.id) ?? BOOKING_DENTISTS[0];
            return {
              id: d.id,
              name: d.full_name,
              demoBadge: fallback?.demoBadge ?? "Clinic Specialist",
              qualificationPlaceholder:
                fallback?.qualificationPlaceholder ?? "Verified Specialist",
              specialisation: d.specialisation,
              languages: d.languages ?? fallback?.languages ?? ["English"],
              bio: d.bio ?? fallback?.bio ?? "",
              image: d.photo_url || fallback?.image || "/images/dentist-1.jpg",
              imageAlt: d.full_name,
              unavailableWeekdays: Array.isArray(d.unavailableWeekdays)
                ? d.unavailableWeekdays
                : [0],
            };
          }
        );
        setDentistsList(hydrated);
        if (Array.isArray(payload.holidays)) {
          setHolidayDates(
            payload.holidays
              .filter((h: { dentist_id: string | null }) => h.dentist_id === null)
              .map((h: { exception_date: string }) => h.exception_date)
          );
        }
      })
      .catch(() => {
        // Safe public catalog fallback
      })
      .finally(() => {
        if (active) setLoadingDentists(false);
      });
    return () => {
      active = false;
      if (slotTimerRef.current) clearTimeout(slotTimerRef.current);
    };
  }, []);

  const selectedTreatmentObj =
    TREATMENTS.find((t) => t.id === selectedTreatmentId) ?? TREATMENTS[0];

  const selectedDentistObj =
    preferredDentistId === ANY_DENTIST_OPTION.id
      ? null
      : dentistsList.find((d) => d.id === preferredDentistId) ?? null;

  const preferredDentistLabel = selectedDentistObj
    ? selectedDentistObj.name
    : ANY_DENTIST_OPTION.name;

  const slotsForDate = requestedDateIso
    ? getTimeSlotsForDate(
        requestedDateIso,
        preferredDentistId === "any" ? null : preferredDentistId,
        new Date()
      )
    : [];

  const availableSlots = slotsForDate.filter((s) => s.isAvailable);

  const handleSelectDentist = (dentistId: string) => {
    setPreferredDentistId(dentistId);
    setSelectedTimeSlot(null);
    setErrors((prev) => ({ ...prev, slot: undefined, summary: undefined }));
    if (requestedDateIso && dentistId !== ANY_DENTIST_OPTION.id) {
      const doc = dentistsList.find((d) => d.id === dentistId);
      if (
        doc &&
        doc.unavailableWeekdays.includes(parseDateIso(requestedDateIso).getDay())
      ) {
        setRequestedDateIso(null);
      }
    }
  };

  const handleGoStep2 = () => {
    const nextErrors: typeof errors = {};
    if (!requestedDateIso) {
      nextErrors.date = "Please choose a preferred date.";
    }
    if (requestedDateIso && availableSlots.length > 0 && !selectedTimeSlot) {
      nextErrors.slot = "Please choose a preferred time slot.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors({
        ...nextErrors,
        summary: "Please pick both a date and an available time slot.",
      });
      return;
    }
    setErrors({});
    setStep(2);
  };

  const handleGoStep3 = () => {
    const fieldErrors = validatePatientDetails(patient);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors({
        ...fieldErrors,
        summary: "Please check your name and mobile number before continuing.",
      });
      return;
    }
    setErrors({});
    setStep(3);
  };

  const handleSubmitRequest = async () => {
    if (submitLockRef.current || isSubmitting || submittedReceipt) return;

    const fieldErrors = validatePatientDetails(patient);
    if (!requestedDateIso || Object.keys(fieldErrors).length > 0) {
      setErrors({
        ...fieldErrors,
        date: !requestedDateIso ? "Please pick a requested date." : undefined,
        summary: "Please check all required fields before submitting.",
      });
      return;
    }

    setErrors({});
    submitLockRef.current = true;
    setIsSubmitting(true);

    const normalizedPhone =
      normalizeIndianMobile(patient.mobileNumber) ?? patient.mobileNumber.trim();

    try {
      const response = await fetch("/api/appointments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredDentistId,
          preferredTreatmentId: selectedTreatmentObj.id,
          preferredTreatmentName: selectedTreatmentObj.name,
          requestedTimeSlot: selectedTimeSlot || "Any open time",
          fullName: patient.fullName.trim(),
          mobileNumber: normalizedPhone,
          requestedDateIso,
          email: patient.email.trim(),
          appointmentUpdatesConsent: patient.appointmentUpdatesConsent,
          followUpConsent: patient.followUpConsent,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrors({
          ...(payload.fieldErrors || {}),
          summary:
            payload.error ||
            "Unable to submit appointment request right now. Please try again.",
        });
        submitLockRef.current = false;
        setIsSubmitting(false);
        return;
      }

      setSubmittedReceipt({
        reference: payload.reference,
        dentistName: payload.preferredDentistLabel || preferredDentistLabel,
        treatmentName:
          payload.preferredTreatmentName || selectedTreatmentObj.name,
        requestedDateIso: payload.requestedDateIso,
        requestedTimeSlot:
          payload.requestedTimeSlot || selectedTimeSlot || "Clinic assigned",
        patientName: patient.fullName.trim(),
        phone: payload.phone || normalizedPhone,
        whatsappUpdatesConsent: Boolean(payload.whatsappUpdatesConsent),
        followUpConsent: Boolean(payload.followUpConsent),
        consentRecordedAtIso:
          payload.consentRecordedAtIso || new Date().toISOString(),
        requiresReceptionVerification: Boolean(
          payload.requiresReceptionVerification
        ),
        trackingToken: payload.trackingToken || null,
        trackingPath: payload.trackingPath || "/check-appointment-status",
      });
    } catch {
      setErrors({
        summary:
          "Network error while contacting booking server. Please check connection and try again.",
      });
      submitLockRef.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    submitLockRef.current = false;
    setSubmittedReceipt(null);
    setStep(1);
    setPreferredDentistId(ANY_DENTIST_OPTION.id);
    setSelectedTreatmentId(resolveTreatmentSelection(initialTreatmentId));
    setRequestedDateIso(null);
    setSelectedTimeSlot(null);
    setPatient(INITIAL_PATIENT);
    setErrors({});
  };

  if (submittedReceipt) {
    return (
      <motion.div
        role="status"
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={
          prefersReduced
            ? { duration: 0.18 }
            : { type: "spring", stiffness: 360, damping: 24 }
        }
        className="space-y-5 py-1"
      >
        <div className="text-center space-y-3">
          <motion.div
            initial={prefersReduced ? false : { scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 22 }
            }
            className="w-14 h-14 rounded-2xl bg-mint-100 border border-teal-200 flex items-center justify-center mx-auto"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-8 h-8 text-teal-700"
              fill="none"
              aria-hidden="true"
            >
              <motion.circle
                cx="12"
                cy="12"
                r="9.5"
                stroke="currentColor"
                strokeWidth="1.75"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.35,
                  ease: "easeOut",
                }}
              />
              <motion.path
                d="M8.5 12.5L10.9 14.9L15.8 9.6"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.38,
                  delay: prefersReduced ? 0 : 0.16,
                  ease: "easeOut",
                }}
              />
            </svg>
          </motion.div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-marigold-400/20 border border-marigold-500/40 text-navy-900 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-marigold-500" />
              Pending confirmation
            </span>
          </div>

          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-mint-50 border border-teal-200 px-3 py-2">
            <span className="font-mono text-sm font-bold text-navy-900">
              Ref: {submittedReceipt.reference}
            </span>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextWithFallback(submittedReceipt.reference);
                if (ok) {
                  setCopiedRef(true);
                  window.setTimeout(() => setCopiedRef(false), 2000);
                }
              }}
              aria-label="Copy booking reference"
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-xs font-semibold text-navy-900 hover:bg-mint-100 transition-colors cursor-pointer"
            >
              {copiedRef ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <Link
              href={submittedReceipt.trackingPath || "/check-appointment-status"}
              onClick={onCloseModal}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-navy-900 transition-colors"
            >
              <span>Check status</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold text-navy-900">
            Appointment request sent
          </h3>

          <p className="text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
            Our reception team will confirm your final time slot shortly.
          </p>
        </div>

        <div className="rounded-xl bg-mint-50 border border-teal-200/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-slate-500 block text-xs">Care focus</span>
            <strong className="text-navy-900">{submittedReceipt.treatmentName}</strong>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Preferred dentist</span>
            <strong className="text-navy-900">{submittedReceipt.dentistName}</strong>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Requested date &amp; slot</span>
            <strong className="text-navy-900">
              {formatDateHuman(submittedReceipt.requestedDateIso)} ·{" "}
              {submittedReceipt.requestedTimeSlot}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Patient</span>
            <strong className="text-navy-900">
              {submittedReceipt.patientName} ({submittedReceipt.phone})
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">WhatsApp updates</span>
            <strong className="text-navy-900">
              {submittedReceipt.whatsappUpdatesConsent ? "Opted in" : "Optional (Off)"}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Payment</span>
            <strong className="text-teal-700">Pay at clinic only</strong>
          </div>
        </div>

        {submittedReceipt.trackingToken && submittedReceipt.trackingPath && (
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-navy-900">
                  Private status link
                </p>
                <p className="text-xs text-slate-500">
                  Save this link to check confirmation and token updates anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const fullUrl =
                    typeof window !== "undefined"
                      ? `${window.location.origin}${submittedReceipt.trackingPath}`
                      : submittedReceipt.trackingPath!;
                  await copyTextWithFallback(fullUrl);
                  setCopiedTracking(true);
                  window.setTimeout(() => setCopiedTracking(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg bg-mint-100 border border-teal-200 text-navy-900 text-xs font-semibold hover:bg-teal-100 cursor-pointer"
              >
                {copiedTracking ? (
                  <>
                    <Check className="w-4 h-4 text-teal-700" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-teal-700" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
            <Link
              href={submittedReceipt.trackingPath}
              onClick={onCloseModal}
              className="block rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-xs text-navy-900 truncate hover:border-teal-600"
            >
              {submittedReceipt.trackingPath}
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              downloadAppointmentIcs({
                bookingRef: submittedReceipt.reference,
                patientName: submittedReceipt.patientName,
                dentistName: submittedReceipt.dentistName,
                treatmentName: submittedReceipt.treatmentName,
                dateIso: submittedReceipt.requestedDateIso,
                timeSlotLabel: submittedReceipt.requestedTimeSlot,
              })
            }
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-sm font-semibold hover:bg-mint-50 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <span>Add to calendar</span>
          </button>

          <Link
            href={submittedReceipt.trackingPath || "/check-appointment-status"}
            onClick={onCloseModal}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 transition-colors"
          >
            <span>Check status</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </Link>

          {onCloseModal ? (
            <button
              type="button"
              onClick={onCloseModal}
              className="inline-flex items-center justify-center min-h-[46px] px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center min-h-[46px] px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Book another
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Visible 3-Step Progress Bar */}
      <div aria-label="Booking progress" className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>Step {step} of 3</span>
          <span>{STEPS[step - 1].title}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <div key={item.num} className="space-y-1">
                <div
                  className={`h-2 rounded-full transition-colors duration-200 ${
                    completed
                      ? "bg-teal-700"
                      : active
                        ? "bg-navy-900"
                        : "bg-slate-200"
                  }`}
                />
                <p
                  className={`text-xs truncate ${
                    active || completed
                      ? "font-semibold text-navy-900"
                      : "text-slate-500"
                  }`}
                >
                  {item.num}. {item.title}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Treatment / Care Focus Selection */}
            <div className="space-y-2">
              <label
                htmlFor="booking-treatment-select"
                className="block text-sm font-semibold text-navy-900"
              >
                What is your visit about?
              </label>
              <select
                id="booking-treatment-select"
                value={selectedTreatmentId}
                onChange={(e) => setSelectedTreatmentId(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy-900 font-medium focus:outline-none focus:border-teal-700"
              >
                {TREATMENTS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.samplePriceRange})
                  </option>
                ))}
              </select>
            </div>

            {/* Preferred Dentist (with shimmer skeleton while hydrating clinic catalog) */}
            {loadingDentists ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-navy-900">
                    Preferred dentist <span className="text-rose-600">*</span>
                  </span>
                  <span className="text-xs text-slate-500">Loading clinic team...</span>
                </div>
                <DentistCardSkeletonGrid count={4} compactBooking />
              </div>
            ) : (
              <DentistSelector
                dentists={dentistsList}
                selectedDentistId={preferredDentistId}
                onSelect={handleSelectDentist}
              />
            )}

            {/* Date Picker */}
            <div>
              <DatePicker
                dentistId={preferredDentistId}
                selectedDateIso={requestedDateIso}
                disabledDatesIso={holidayDates}
                hasError={Boolean(errors.date)}
                onSelectDate={(iso) => {
                  setRequestedDateIso(iso);
                  setSelectedTimeSlot(null);
                  if (slotTimerRef.current) clearTimeout(slotTimerRef.current);
                  setLoadingSlots(true);
                  slotTimerRef.current = setTimeout(() => setLoadingSlots(false), 160);
                  setErrors((prev) => ({
                    ...prev,
                    date: undefined,
                    slot: undefined,
                    summary: undefined,
                  }));
                }}
              />
              {errors.date && (
                <p role="alert" className="mt-1.5 text-sm font-medium text-rose-700">
                  {errors.date}
                </p>
              )}
            </div>

            {/* Available Time Slots */}
            {requestedDateIso && (
              <div className="space-y-2.5 rounded-xl bg-mint-50 border border-teal-200/70 p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                    <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    Available time slots ({loadingSlots ? "..." : availableSlots.length})
                  </span>
                  <span className="text-xs text-slate-500">IST (Demo)</span>
                </div>

                {loadingSlots ? (
                  <TimeSlotSkeletonGrid count={8} />
                ) : availableSlots.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No open slots left on this date. Please select another date.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {slotsForDate.map((slot) => {
                      const active = selectedTimeSlot === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.isAvailable}
                          onClick={() => {
                            setSelectedTimeSlot(slot.time);
                            setErrors((prev) => ({
                              ...prev,
                              slot: undefined,
                              summary: undefined,
                            }));
                          }}
                          className={`min-h-[44px] px-2 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                            !slot.isAvailable
                              ? "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"
                              : active
                                ? "bg-teal-700 border-teal-700 text-white cursor-pointer"
                                : "bg-white border-slate-200 text-navy-900 hover:border-teal-700 cursor-pointer"
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}

                {errors.slot && (
                  <p role="alert" className="text-sm font-medium text-rose-700">
                    {errors.slot}
                  </p>
                )}
              </div>
            )}

            {errors.summary && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errors.summary}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoStep2}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white text-base font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              <span>Continue to your details</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step-2"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <PatientDetailsForm
              patient={patient}
              errors={errors}
              onChange={(updated) => {
                setPatient(updated);
                if (Object.keys(errors).length > 0) {
                  setErrors(validatePatientDetails(updated));
                }
              }}
            />

            {/* Optional Communication Controls */}
            <div className="space-y-2.5 rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-sm font-semibold text-navy-900">
                WhatsApp &amp; follow-up preferences (optional)
              </p>

              <label
                htmlFor="consent-updates"
                className="flex items-start gap-3 rounded-xl p-3 border bg-white border-slate-200 hover:border-teal-600 cursor-pointer min-h-[48px]"
              >
                <input
                  id="consent-updates"
                  type="checkbox"
                  checked={patient.appointmentUpdatesConsent}
                  onChange={(e) =>
                    setPatient({
                      ...patient,
                      appointmentUpdatesConsent: e.target.checked,
                    })
                  }
                  className="mt-1 h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700 shrink-0"
                />
                <span className="text-sm text-navy-900">
                  <strong>Send WhatsApp appointment updates</strong>{" "}
                  <span className="text-slate-500 font-normal">(optional)</span>
                  <span className="block text-xs text-slate-500 mt-0.5">
                    Confirmation notice and a single 60-minute reminder before
                    your confirmed visit.
                  </span>
                </span>
              </label>

              <label
                htmlFor="consent-followup"
                className="flex items-start gap-3 rounded-xl p-3 border bg-white border-slate-200 hover:border-teal-600 cursor-pointer min-h-[48px]"
              >
                <input
                  id="consent-followup"
                  type="checkbox"
                  checked={patient.followUpConsent}
                  onChange={(e) =>
                    setPatient({ ...patient, followUpConsent: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700 shrink-0"
                />
                <span className="text-sm text-navy-900">
                  <strong>Post-visit care check-in messages</strong>{" "}
                  <span className="text-slate-500 font-normal">(optional)</span>
                </span>
              </label>
            </div>

            {errors.summary && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errors.summary}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(1);
                }}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-navy-900 text-base font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleGoStep3}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-navy-900 text-white text-base font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
              >
                <span>Review</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.form
            key="step-3"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmitRequest();
            }}
            noValidate
            className="space-y-5"
          >
            <div className="rounded-xl bg-mint-50 border border-teal-200/80 p-4 space-y-3">
              <h3 className="text-base font-bold text-navy-900">
                Review your request
              </h3>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Care focus</dt>
                  <dd className="font-semibold text-navy-900">
                    {selectedTreatmentObj.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Preferred clinician</dt>
                  <dd className="font-semibold text-navy-900">
                    {preferredDentistLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Date &amp; time slot</dt>
                  <dd className="font-semibold text-navy-900">
                    {formatDateHuman(requestedDateIso)} ·{" "}
                    {selectedTimeSlot || "Any open time"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Patient</dt>
                  <dd className="font-semibold text-navy-900">
                    {patient.fullName.trim()} (
                    {normalizeIndianMobile(patient.mobileNumber) ??
                      patient.mobileNumber}
                    )
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">WhatsApp updates</dt>
                  <dd className="font-semibold text-navy-900">
                    {patient.appointmentUpdatesConsent ? "Yes (Opted in)" : "No (Optional)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Fee policy</dt>
                  <dd className="font-semibold text-teal-700">
                    Pay at clinic · {selectedTreatmentObj.samplePriceRange}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-3 flex items-center gap-2.5 text-sm font-medium text-navy-900">
              <CreditCard className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Payment at Clinic – No online payment required.</span>
            </div>

            {errors.summary && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errors.summary}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setErrors({});
                  setStep(2);
                }}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-navy-900 text-base font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Edit details</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Sending request...</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm request</span>
                  </>
                )}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Our clinic reception confirms all requests before your visit.</span>
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
