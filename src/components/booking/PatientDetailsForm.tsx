"use client";

import { User, Phone, Mail, ShieldAlert } from "lucide-react";
import type { PatientDetails } from "@/data/bookingMockData";

export interface PatientFieldErrors {
  fullName?: string;
  mobileNumber?: string;
  email?: string;
  appointmentUpdatesConsent?: string;
}

/**
 * Validates and normalizes Indian (+91) mobile numbers.
 * Rejects numbers under/over 10 local digits, numbers not starting with 6-9,
 * and repeated all-same digit patterns (e.g. 9999999999).
 */
export function normalizeIndianMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  if (/^(\d)\1{9}$/.test(digits)) return null;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function validatePatientDetails(
  patient: PatientDetails
): PatientFieldErrors {
  const errors: PatientFieldErrors = {};
  const trimmedName = patient.fullName.trim();
  const trimmedEmail = patient.email.trim();

  if (trimmedName.length < 2) {
    errors.fullName = "Please enter the patient's full name.";
  }

  if (!normalizeIndianMobile(patient.mobileNumber)) {
    errors.mobileNumber =
      "Please enter a valid 10-digit Indian mobile number (+91, starting 6–9).";
  }

  if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address or leave this blank.";
  }

  if (!patient.appointmentUpdatesConsent) {
    errors.appointmentUpdatesConsent =
      "Consent for WhatsApp appointment updates and reminders is required to submit your request.";
  }

  return errors;
}

interface PatientDetailsFormProps {
  patient: PatientDetails;
  errors: PatientFieldErrors;
  onChange: (updated: PatientDetails) => void;
}

export function PatientDetailsForm({
  patient,
  errors,
  onChange,
}: PatientDetailsFormProps) {
  return (
    <div className="space-y-4">
      {/* Full Name */}
      <div>
        <label
          htmlFor="modal-patient-name"
          className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
        >
          Full Name <span className="text-rose-600">*</span>
        </label>
        <div className="relative">
          <User
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="modal-patient-name"
            type="text"
            autoComplete="name"
            placeholder="Patient full name"
            value={patient.fullName}
            onChange={(e) =>
              onChange({ ...patient, fullName: e.target.value })
            }
            aria-invalid={Boolean(errors.fullName)}
            className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              errors.fullName
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-300 focus:border-teal-600 focus:ring-teal-500/20"
            }`}
          />
        </div>
        {errors.fullName && (
          <p role="alert" className="mt-1 text-xs font-semibold text-rose-700">
            {errors.fullName}
          </p>
        )}
      </div>

      {/* India +91 Mobile & Optional Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="modal-patient-mobile"
            className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
          >
            Mobile Number (India) <span className="text-rose-600">*</span>
          </label>
          <div className="flex rounded-xl overflow-hidden border border-slate-300 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-500/20 bg-white">
            <span className="inline-flex items-center gap-1 px-3 bg-slate-100 border-r border-slate-200 text-xs font-extrabold text-navy-900 shrink-0">
              <Phone className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              +91
            </span>
            <input
              id="modal-patient-mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="98765 43210"
              value={patient.mobileNumber}
              onChange={(e) =>
                onChange({ ...patient, mobileNumber: e.target.value })
              }
              aria-invalid={Boolean(errors.mobileNumber)}
              className="w-full px-3 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          {errors.mobileNumber && (
            <p role="alert" className="mt-1 text-xs font-semibold text-rose-700">
              {errors.mobileNumber}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="modal-patient-email"
            className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
          >
            Email Address{" "}
            <span className="font-normal normal-case text-slate-500">
              (Optional)
            </span>
          </label>
          <div className="relative">
            <Mail
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="modal-patient-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={patient.email}
              onChange={(e) => onChange({ ...patient, email: e.target.value })}
              aria-invalid={Boolean(errors.email)}
              className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.email
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-300 focus:border-teal-600 focus:ring-teal-500/20"
              }`}
            />
          </div>
          {errors.email && (
            <p role="alert" className="mt-1 text-xs font-semibold text-rose-700">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 text-[11px] text-slate-600">
        <ShieldAlert className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Contact &amp; Privacy Notice:</strong> Our clinic team will contact you
          regarding your appointment request to confirm your dentist and time slot. Do
          not enter medical history, diagnoses, or prescription details.
        </span>
      </div>
    </div>
  );
}
