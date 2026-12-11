"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileDown,
  Loader2,
  MessageSquare,
  QrCode,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";

interface LookupResult {
  bookingRef: string;
  status: string;
  isConfirmed: boolean;
  patientName: string;
  preferredDentistLabel: string;
  requestedDate: string;
  assignedDentistName: string | null;
  confirmedDate: string | null;
  confirmedTimeLabel: string | null;
  tokenNumber: number | null;
  estimatedWaitMinutes: number | null;
  paymentMode: string;
  documentNumber: string | null;
  verificationUrl: string | null;
  whatsappDelivery: {
    patientOptedIn: boolean;
    postVisitFollowupOptedIn?: boolean;
    cloudApiConfigured: boolean;
    summary: string;
  };
}

export default function PatientConfirmationPortalPage() {
  const [bookingRef, setBookingRef] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [withdrawingConsent, setWithdrawingConsent] = useState(false);
  const [consentFeedback, setConsentFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConsentFeedback(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/public/confirmation-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef, mobileNumber }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Unable to find matching appointment.");
        return;
      }
      setResult(payload);
    } catch {
      setError("Network error checking appointment status.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result?.isConfirmed || downloading) return;
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch("/api/public/confirmation-slip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef, mobileNumber }),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error || "Unable to download confirmation slip.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${result.documentNumber || result.bookingRef}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleWithdrawFollowupConsent = async () => {
    if (!result || withdrawingConsent) return;
    setWithdrawingConsent(true);
    setError(null);
    setConsentFeedback(null);
    try {
      const res = await fetch("/api/public/consent-withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingRef,
          mobileNumber,
          scope: "followup_only",
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Unable to withdraw follow-up consent.");
        return;
      }
      setResult((prev) =>
        prev
          ? {
              ...prev,
              whatsappDelivery: {
                ...prev.whatsappDelivery,
                postVisitFollowupOptedIn: false,
              },
            }
          : prev
      );
      setConsentFeedback(
        payload.message ||
          "Optional follow-up consent withdrawn and pending follow-ups cancelled."
      );
    } catch {
      setError("Network error while updating communication preferences.");
    } finally {
      setWithdrawingConsent(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1 py-10 sm:py-14 px-4">
        <div className="max-w-xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Patient Visit Access
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Appointment Status &amp; Confirmation Slip
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Enter both your Booking Reference and registered +91 mobile number to
              check approval status and download your A4 PDF slip once confirmed.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div>
              <label
                htmlFor="lookup-ref"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
              >
                Booking Reference *
              </label>
              <input
                id="lookup-ref"
                type="text"
                required
                placeholder="e.g. SC-2026-4812"
                value={bookingRef}
                onChange={(e) => setBookingRef(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-navy-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-mobile"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
              >
                Registered Mobile Number (+91) *
              </label>
              <input
                id="lookup-mobile"
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-teal-300" />
              )}
              <span>Check Status &amp; Slip</span>
            </button>
          </form>

          {result && (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
              {result.isConfirmed ? (
                <>
                  <div className="flex items-center gap-2.5 text-teal-800">
                    <CheckCircle2 className="w-6 h-6 text-teal-600 shrink-0" />
                    <div>
                      <p className="text-base font-extrabold text-navy-900">
                        Confirmed Appointment ({result.bookingRef})
                      </p>
                      <p className="text-xs text-slate-500">
                        Confirmation slip {result.documentNumber || ""} ready
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Patient</span>
                      <strong className="text-navy-900">{result.patientName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Assigned Dentist</span>
                      <strong className="text-navy-900">
                        {result.assignedDentistName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Confirmed Date &amp; Time</span>
                      <strong className="text-navy-900">
                        {result.confirmedDate} • {result.confirmedTimeLabel}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Token Number</span>
                      <strong className="text-teal-700">
                        Token #{result.tokenNumber}
                      </strong>
                    </div>
                  </div>

                  <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3 flex items-start gap-2 text-xs text-teal-950">
                    <MessageSquare className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <span>{result.whatsappDelivery.summary}</span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleDownloadPdf}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 cursor-pointer"
                    >
                      {downloading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileDown className="w-4 h-4 text-teal-300" />
                      )}
                      <span>Download A4 Confirmation PDF</span>
                    </button>

                    {result.verificationUrl && (
                      <Link
                        href={result.verificationUrl}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 text-navy-900 text-xs sm:text-sm font-bold hover:bg-slate-50"
                      >
                        <QrCode className="w-4 h-4 text-teal-600" />
                        <span>Live QR Page</span>
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-amber-800 font-extrabold text-sm">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>
                      Status: {result.status} (Confirmation Slip Not Issued Yet)
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    A pending or non-confirmed request is never treated as a confirmed
                    appointment. Once reception approves your request and assigns your
                    dentist, exact time slot, and token number, your downloadable PDF
                    confirmation slip will unlock here automatically.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-start gap-2 text-xs text-slate-600">
                    <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-navy-900 block">
                        Optional Post-Visit Follow-Up Consent
                      </span>
                      <span>
                        {result.whatsappDelivery.postVisitFollowupOptedIn
                          ? "Currently opted in for optional post-visit follow-up messages."
                          : "Not opted in (or withdrawn) — no optional follow-up messages will be scheduled."}
                      </span>
                    </div>
                  </div>
                  {result.whatsappDelivery.postVisitFollowupOptedIn && (
                    <button
                      type="button"
                      disabled={withdrawingConsent}
                      onClick={handleWithdrawFollowupConsent}
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-bold hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {withdrawingConsent ? "Updating..." : "Withdraw Follow-Up Consent"}
                    </button>
                  )}
                </div>

                {consentFeedback && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
                    {consentFeedback}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
