"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import {
  ANY_DENTIST_OPTION,
  BOOKING_DENTISTS,
  type PatientDetails,
} from "@/data/bookingMockData";
import { formatDateHuman, parseDateIso } from "@/lib/availability";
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
  onCloseModal?: () => void;
}

interface SubmittedReceipt {
  reference: string;
  dentistName: string;
  requestedDateIso: string;
  patientName: string;
  phone: string;
  followUpConsent: boolean;
  consentRecordedAtIso: string;
  requiresReceptionVerification: boolean;
  trackingToken?: string | null;
  trackingPath?: string;
}

export function AppointmentBookingFlow({
  initialDentistId = "any",
  onCloseModal,
}: AppointmentBookingFlowProps) {
  const [preferredDentistId, setPreferredDentistId] = useState<string>(
    initialDentistId || ANY_DENTIST_OPTION.id
  );
  const [dentistsList, setDentistsList] = useState(BOOKING_DENTISTS);
  const [holidayDates, setHolidayDates] = useState<string[]>([]);
  const [requestedDateIso, setRequestedDateIso] = useState<string | null>(null);
  const [patient, setPatient] = useState<PatientDetails>(INITIAL_PATIENT);
  const [errors, setErrors] = useState<
    PatientFieldErrors & { date?: string; summary?: string }
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<SubmittedReceipt | null>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (initialDentistId) {
      setPreferredDentistId(initialDentistId);
    }
  }, [initialDentistId]);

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
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedDentistObj =
    preferredDentistId === ANY_DENTIST_OPTION.id
      ? null
      : dentistsList.find((d) => d.id === preferredDentistId) ?? null;

  const preferredDentistLabel = selectedDentistObj
    ? selectedDentistObj.name
    : ANY_DENTIST_OPTION.name;

  const handleSelectDentist = (dentistId: string) => {
    setPreferredDentistId(dentistId);
    setErrors((prev) => ({ ...prev, summary: undefined }));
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

  const handleSubmitRequest = async () => {
    if (submitLockRef.current || isSubmitting || submittedReceipt) return;

    const fieldErrors = validatePatientDetails(patient);
    const dateError = requestedDateIso
      ? undefined
      : "Please pick a requested appointment date.";

    if (dateError || Object.keys(fieldErrors).length > 0 || !requestedDateIso) {
      setErrors({
        ...fieldErrors,
        date: dateError,
        summary: "Please review the highlighted fields before submitting.",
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
        requestedDateIso: payload.requestedDateIso,
        patientName: patient.fullName.trim(),
        phone: payload.phone || normalizedPhone,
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
          "Network error while contacting clinic booking server. Please verify connection and try again.",
      });
      submitLockRef.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    submitLockRef.current = false;
    setSubmittedReceipt(null);
    setPreferredDentistId(ANY_DENTIST_OPTION.id);
    setRequestedDateIso(null);
    setPatient(INITIAL_PATIENT);
    setErrors({});
  };

  if (submittedReceipt) {
    return (
      <div role="status" className="space-y-5 py-2">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-teal-600" aria-hidden="true" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold uppercase tracking-wider">
              Status: Pending Clinic Approval
            </span>
            <span className="font-mono text-xs font-extrabold text-navy-900 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full">
              Ref: {submittedReceipt.reference}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-extrabold text-navy-900">
            Appointment Request Received
          </h3>

          <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto">
            Your appointment request is saved as <strong>Pending</strong> (no time slot
            or token has been assigned yet). Our clinic team will review your preferred
            dentist and contact you shortly to confirm your actual appointment date and time.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-slate-500 block">Preferred Dentist</span>
            <strong className="text-navy-900">{submittedReceipt.dentistName}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Requested Date</span>
            <strong className="text-navy-900">
              {formatDateHuman(submittedReceipt.requestedDateIso)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Patient</span>
            <strong className="text-navy-900">
              {submittedReceipt.patientName}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Mobile</span>
            <strong className="text-navy-900">{submittedReceipt.phone}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Payment</span>
            <strong className="text-teal-800">
              Payment at Clinic – No online payment required.
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Follow-Up Opt-In</span>
            <strong className="text-navy-900">
              {submittedReceipt.followUpConsent ? "Yes (Optional)" : "No"}
            </strong>
          </div>
        </div>

        {submittedReceipt.requiresReceptionVerification && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 font-semibold">
            Minor Verification Note: Because the patient is under 18, our
            receptionist will verify guardian permission before confirming.
          </div>
        )}

        {submittedReceipt.trackingToken && submittedReceipt.trackingPath && (
          <div className="rounded-2xl bg-teal-50/70 border border-teal-200 p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-extrabold text-teal-950">
                  Private Appointment Tracking Link
                </p>
                <p className="text-[11px] text-teal-800">
                  Save or bookmark this private link to check live confirmation, dentist assignment, and token updates anytime without logging in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const fullUrl =
                    typeof window !== "undefined"
                      ? `${window.location.origin}${submittedReceipt.trackingPath}`
                      : submittedReceipt.trackingPath!;
                  void navigator.clipboard?.writeText(fullUrl);
                  setCopiedTracking(true);
                  setTimeout(() => setCopiedTracking(false), 2500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-900 font-bold hover:bg-teal-100 cursor-pointer"
              >
                {copiedTracking ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Private Link</span>
                  </>
                )}
              </button>
            </div>
            <Link
              href={submittedReceipt.trackingPath}
              onClick={onCloseModal}
              className="block rounded-xl bg-white border border-teal-200 px-3 py-2 font-mono text-[11px] text-navy-900 truncate hover:border-teal-500"
            >
              {submittedReceipt.trackingPath}
            </Link>
          </div>
        )}

        <p className="text-[11px] text-slate-500 text-center">
          Consent timestamp recorded: {submittedReceipt.consentRecordedAtIso}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          {onCloseModal ? (
            <button
              type="button"
              onClick={onCloseModal}
              className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Done &amp; Return to Site
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors"
            >
              Return to Home
            </Link>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Submit Another Request
          </button>
          <Link
            href={submittedReceipt.trackingPath || "/check-appointment-status"}
            onClick={onCloseModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors"
          >
            <span>Check Appointment Status</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmitRequest();
      }}
      noValidate
      className="space-y-5"
    >
      {/* A. Preferred Dentist */}
      <DentistSelector
        dentists={dentistsList}
        selectedDentistId={preferredDentistId}
        onSelect={handleSelectDentist}
      />

      {/* B, C, D, E, G. Patient Information + Minor Check */}
      <PatientDetailsForm
        patient={patient}
        errors={errors}
        onChange={(updated) => {
          setPatient(updated);
          if (Object.keys(errors).length > 0) {
            setErrors((prev) => ({
              ...validatePatientDetails(updated),
              date: prev.date,
              summary: undefined,
            }));
          }
        }}
      />

      {/* F. Appointment Date */}
      <div>
        <DatePicker
          dentistId={preferredDentistId}
          selectedDateIso={requestedDateIso}
          disabledDatesIso={holidayDates}
          hasError={Boolean(errors.date)}
          onSelectDate={(iso) => {
            setRequestedDateIso(iso);
            setErrors((prev) => ({
              ...prev,
              date: undefined,
              summary: undefined,
            }));
          }}
        />
        {errors.date && (
          <p role="alert" className="mt-1 text-xs font-semibold text-rose-700">
            {errors.date}
          </p>
        )}
      </div>

      {/* Separate Communication Consent Controls */}
      <div className="space-y-2.5 rounded-2xl bg-slate-50/90 border border-slate-200 p-3.5 sm:p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
          Communication Preferences
        </p>

        {/* Required: WhatsApp Appointment Updates & Reminders */}
        <label
          htmlFor="consent-updates"
          className={`flex items-start gap-2.5 rounded-xl p-2.5 border cursor-pointer transition-colors ${
            errors.appointmentUpdatesConsent
              ? "bg-rose-50/70 border-rose-300"
              : "bg-white border-slate-200 hover:border-teal-400"
          }`}
        >
          <input
            id="consent-updates"
            type="checkbox"
            checked={patient.appointmentUpdatesConsent}
            onChange={(e) => {
              const updated = {
                ...patient,
                appointmentUpdatesConsent: e.target.checked,
              };
              setPatient(updated);
              if (errors.appointmentUpdatesConsent) {
                setErrors((prev) => ({
                  ...prev,
                  appointmentUpdatesConsent: undefined,
                  summary: undefined,
                }));
              }
            }}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-xs text-slate-700 leading-relaxed">
            <strong className="text-navy-900">
              WhatsApp appointment updates and reminders
            </strong>{" "}
            <span className="text-rose-600 font-bold">*</span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              Receive confirmation status and pre-visit appointment reminders.
            </span>
          </span>
        </label>
        {errors.appointmentUpdatesConsent && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {errors.appointmentUpdatesConsent}
          </p>
        )}

        {/* Optional: Post-Visit Follow-Up Messages */}
        <label
          htmlFor="consent-followup"
          className="flex items-start gap-2.5 rounded-xl p-2.5 border bg-white border-slate-200 hover:border-teal-400 cursor-pointer transition-colors"
        >
          <input
            id="consent-followup"
            type="checkbox"
            checked={patient.followUpConsent}
            onChange={(e) =>
              setPatient({ ...patient, followUpConsent: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-xs text-slate-700 leading-relaxed">
            <strong className="text-navy-900">
              Optional post-visit follow-up messages
            </strong>{" "}
            <span className="text-slate-500 font-normal">(Optional)</span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              Agree to receive clinic-scheduled hygiene check-in reminders after
              your visit. You can submit without selecting this.
            </span>
          </span>
        </label>
      </div>

      {/* Payment Information */}
      <div className="rounded-xl bg-teal-50/75 border border-teal-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-teal-950">
        <CreditCard className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
        <span>Payment at Clinic – No online payment required.</span>
      </div>

      {errors.summary && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errors.summary}</span>
        </div>
      )}

      {/* Final Submit CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
          <span>Request reviewed by reception before slot confirmation.</span>
        </span>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white text-sm font-bold shadow-md hover:bg-teal-700 disabled:opacity-60 transition-all cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Submitting Request...</span>
            </>
          ) : (
            <>
              <CalendarCheck className="w-4 h-4 text-teal-300" aria-hidden="true" />
              <span>Submit Appointment Request</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
