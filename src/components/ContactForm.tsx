"use client";

import { useState, type FormEvent } from "react";
import { Send, CheckCircle2, Info, RotateCcw } from "lucide-react";

interface ContactFormValues {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

interface ContactFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

const INITIAL_VALUES: ContactFormValues = {
  fullName: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const SUBJECT_OPTIONS = [
  "General Dental Consultation",
  "Teeth Cleaning Inquiry",
  "Root Canal Consultation",
  "Braces & Aligners",
  "Dental Implants Consultation",
  "Pediatric Dental Inquiry",
  "Other Clinic Question",
];

function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Please enter a valid email address (e.g., name@example.com).";
  }

  const digits = values.phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 13) {
    errors.phone = "Please enter a valid 10-digit sample phone number.";
  }

  if (!values.subject.trim()) {
    errors.subject = "Please select a subject for your inquiry.";
  }

  if (values.message.trim().length < 10) {
    errors.message = "Please enter a short message (at least 10 characters).";
  }

  return errors;
}

export function ContactForm() {
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateContactForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitted(true);
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmitted(false);
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
      <div className="space-y-2.5 mb-5">
        <h3 className="text-xl sm:text-2xl font-bold text-navy-900">
          Send a demo message
        </h3>
        <div
          role="note"
          className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2 text-sm text-amber-950"
        >
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-1" aria-hidden="true" />
          <span>
            <strong>Demo form:</strong> Messages stay local in the browser for
            demonstration only. Do not enter real patient or medical data.
          </span>
        </div>
      </div>

      {submitted ? (
        <div
          role="status"
          className="rounded-2xl bg-mint-100 border border-teal-200 p-6 sm:p-8 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h4 className="text-lg font-bold text-navy-900">
              Demo inquiry preview recorded
            </h4>
            <p className="text-base text-slate-600 max-w-md mx-auto">
              Thank you, <strong>{values.fullName.trim()}</strong>. Your demo
              fields validated locally without sending data to a server.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-base font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset form</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-full-name"
                className="block text-sm font-semibold text-navy-900 mb-1.5"
              >
                Full name <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-full-name"
                type="text"
                required
                placeholder="e.g., Aarav Sample"
                value={values.fullName}
                onChange={(e) => {
                  const next = { ...values, fullName: e.target.value };
                  setValues(next);
                  if (errors.fullName) setErrors(validateContactForm(next));
                }}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? "contact-full-name-err" : undefined
                }
                className={`w-full min-h-[46px] rounded-xl border px-3.5 py-2.5 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.fullName
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-teal-700 focus:ring-teal-700/15"
                }`}
              />
              {errors.fullName && (
                <p
                  id="contact-full-name-err"
                  role="alert"
                  className="mt-1 text-sm font-medium text-rose-700"
                >
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-sm font-semibold text-navy-900 mb-1.5"
              >
                Email address <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                required
                placeholder="e.g., sample@example.com"
                value={values.email}
                onChange={(e) => {
                  const next = { ...values, email: e.target.value };
                  setValues(next);
                  if (errors.email) setErrors(validateContactForm(next));
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? "contact-email-err" : undefined
                }
                className={`w-full min-h-[46px] rounded-xl border px-3.5 py-2.5 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.email
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-teal-700 focus:ring-teal-700/15"
                }`}
              />
              {errors.email && (
                <p
                  id="contact-email-err"
                  role="alert"
                  className="mt-1 text-sm font-medium text-rose-700"
                >
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-phone"
                className="block text-sm font-semibold text-navy-900 mb-1.5"
              >
                Phone number <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-phone"
                type="tel"
                required
                placeholder="e.g., 9000011111"
                value={values.phone}
                onChange={(e) => {
                  const next = { ...values, phone: e.target.value };
                  setValues(next);
                  if (errors.phone) setErrors(validateContactForm(next));
                }}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? "contact-phone-err" : undefined
                }
                className={`w-full min-h-[46px] rounded-xl border px-3.5 py-2.5 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.phone
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-teal-700 focus:ring-teal-700/15"
                }`}
              />
              {errors.phone && (
                <p
                  id="contact-phone-err"
                  role="alert"
                  className="mt-1 text-sm font-medium text-rose-700"
                >
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-sm font-semibold text-navy-900 mb-1.5"
              >
                Subject <span className="text-rose-600">*</span>
              </label>
              <select
                id="contact-subject"
                required
                value={values.subject}
                onChange={(e) => {
                  const next = { ...values, subject: e.target.value };
                  setValues(next);
                  if (errors.subject) setErrors(validateContactForm(next));
                }}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={
                  errors.subject ? "contact-subject-err" : undefined
                }
                className={`w-full min-h-[46px] rounded-xl border bg-white px-3.5 py-2.5 text-base text-navy-900 focus:outline-none focus:ring-2 ${
                  errors.subject
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-teal-700 focus:ring-teal-700/15"
                }`}
              >
                <option value="">Select a topic...</option>
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.subject && (
                <p
                  id="contact-subject-err"
                  role="alert"
                  className="mt-1 text-sm font-medium text-rose-700"
                >
                  {errors.subject}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-sm font-semibold text-navy-900 mb-1.5"
            >
              Message <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="contact-message"
              rows={3}
              required
              placeholder="Write a sample inquiry..."
              value={values.message}
              onChange={(e) => {
                const next = { ...values, message: e.target.value };
                setValues(next);
                if (errors.message) setErrors(validateContactForm(next));
              }}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                errors.message ? "contact-message-err" : undefined
              }
              className={`w-full rounded-xl border px-3.5 py-2.5 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-none ${
                errors.message
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-300 focus:border-teal-700 focus:ring-teal-700/15"
              }`}
            />
            {errors.message && (
              <p
                id="contact-message-err"
                role="alert"
                className="mt-1 text-sm font-medium text-rose-700"
              >
                {errors.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send demo message</span>
          </button>
        </form>
      )}
    </div>
  );
}
