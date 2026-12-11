"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  Hash,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";

type DisplayStatus =
  | "Pending"
  | "Confirmed"
  | "Rescheduled"
  | "Cancelled"
  | "Rejected"
  | "Completed"
  | "No-Show";

interface StatusResult {
  bookingRef: string;
  status: DisplayStatus;
  requestedDate: string;
  confirmedDate: string | null;
  confirmedTimeLabel: string | null;
  assignedDentistName: string | null;
  assignedDentistSpecialisation: string | null;
  tokenNumber: number | null;
}

const STATUS_STYLE: Record<
  DisplayStatus,
  { badge: string; note: string }
> = {
  Pending: {
    badge: "bg-amber-50 text-amber-900 border-amber-200",
    note: "Your appointment request is Pending clinic review. Reception will contact you once a dentist and time slot are assigned.",
  },
  Confirmed: {
    badge: "bg-teal-50 text-teal-800 border-teal-200",
    note: "Your appointment is Confirmed. Please bring your booking reference and arrive slightly before your scheduled time.",
  },
  Rescheduled: {
    badge: "bg-sky-50 text-sky-900 border-sky-200",
    note: "Your appointment has been Rescheduled by clinic reception. Please review the updated date, time, dentist, and token below.",
  },
  Completed: {
    badge: "bg-slate-100 text-slate-800 border-slate-300",
    note: "This visit has been marked Completed.",
  },
  Cancelled: {
    badge: "bg-slate-100 text-slate-700 border-slate-300",
    note: "This appointment request has been Cancelled.",
  },
  Rejected: {
    badge: "bg-rose-50 text-rose-800 border-rose-200",
    note: "This appointment request could not be accommodated and was Rejected. Please submit a new request for another date.",
  },
  "No-Show": {
    badge: "bg-orange-50 text-orange-800 border-orange-200",
    note: "This appointment was marked as No-Show. Please submit a new request if you still need a consultation.",
  },
};

function StatusIcon({ status }: { status: DisplayStatus }) {
  if (status === "Confirmed" || status === "Completed") {
    return <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />;
  }
  if (status === "Rescheduled") {
    return <RefreshCw className="w-5 h-5 text-sky-700 shrink-0" />;
  }
  if (status === "Rejected") {
    return <XCircle className="w-5 h-5 text-rose-600 shrink-0" />;
  }
  if (status === "Cancelled" || status === "No-Show") {
    return <Ban className="w-5 h-5 text-slate-500 shrink-0" />;
  }
  return <Clock className="w-5 h-5 text-amber-600 shrink-0" />;
}

function formatDateNice(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function StatusTrackingContent() {
  const searchParams = useSearchParams();
  const urlToken = searchParams.get("token")?.trim() || "";

  const [mode, setMode] = useState<"token" | "lookup">(
    urlToken ? "token" : "token"
  );
  const [trackingToken, setTrackingToken] = useState(urlToken);
  const [bookingRef, setBookingRef] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [loading, setLoading] = useState(Boolean(urlToken));
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusResult | null>(null);
  const [lastQuery, setLastQuery] = useState<
    | { trackingToken: string }
    | { bookingRef: string; mobileNumber: string }
    | null
  >(urlToken ? { trackingToken: urlToken } : null);

  const fetchStatus = useCallback(
    async (
      payload:
        | { trackingToken: string }
        | { bookingRef: string; mobileNumber: string }
    ) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/public/appointment-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setResult(null);
          setError(data.error || "Unable to verify appointment status.");
          return;
        }
        setResult(data);
        setLastQuery(payload);
      } catch {
        setError("Network error checking appointment status.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (urlToken) {
      setMode("token");
      setTrackingToken(urlToken);
      void fetchStatus({ trackingToken: urlToken });
    }
  }, [urlToken, fetchStatus]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "token") {
      await fetchStatus({ trackingToken: trackingToken.trim() });
    } else {
      await fetchStatus({
        bookingRef: bookingRef.trim(),
        mobileNumber: mobileNumber.trim(),
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-xs font-bold text-teal-800">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Private Appointment Status Tracking</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Check Appointment Status
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
          Open your private tracking link or verify with your booking reference and
          registered mobile number. No patient account or password is required.
        </p>
      </div>

      {/* Mode Switch & Lookup Form */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode("token");
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "token"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-600 hover:text-navy-900"
            }`}
          >
            Private Tracking Token
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("lookup");
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "lookup"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-600 hover:text-navy-900"
            }`}
          >
            Booking Ref + Mobile
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "token" ? (
            <div>
              <label
                htmlFor="tracking-token-input"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
              >
                Private Tracking Token <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="tracking-token-input"
                  type="text"
                  required
                  minLength={24}
                  placeholder="Paste the private tracking token from your booking receipt"
                  value={trackingToken}
                  onChange={(e) => setTrackingToken(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm font-mono text-navy-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="track-ref"
                  className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
                >
                  Booking Reference <span className="text-rose-600">*</span>
                </label>
                <input
                  id="track-ref"
                  type="text"
                  required
                  placeholder="SC-2026-1234"
                  value={bookingRef}
                  onChange={(e) => setBookingRef(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase text-navy-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label
                  htmlFor="track-mobile"
                  className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
                >
                  Registered Mobile (+91) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="track-mobile"
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          )}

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
            <span>Check Appointment Status</span>
          </button>
        </form>
      </div>

      {/* Sanitized Status Card */}
      {result && (
        <div
          role="region"
          aria-label="Appointment Status Summary"
          className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <StatusIcon status={result.status} />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Booking Reference
                </p>
                <p className="font-mono text-base font-extrabold text-navy-900">
                  {result.bookingRef}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold border ${STATUS_STYLE[result.status].badge}`}
              >
                {result.status}
              </span>
              {lastQuery && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void fetchStatus(lastQuery)}
                  title="Refresh latest status"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {STATUS_STYLE[result.status].note}
          </p>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-500 block">Requested Date</span>
                <strong className="text-navy-900">
                  {formatDateNice(result.requestedDate)}
                </strong>
              </div>
            </div>

            {(result.status === "Confirmed" ||
              result.status === "Rescheduled" ||
              result.status === "Completed") && (
              <>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">
                      Confirmed Date &amp; Time
                    </span>
                    <strong className="text-navy-900">
                      {result.confirmedDate
                        ? formatDateNice(result.confirmedDate)
                        : "—"}
                      {result.confirmedTimeLabel
                        ? ` • ${result.confirmedTimeLabel}`
                        : ""}
                    </strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Stethoscope className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Assigned Dentist</span>
                    <strong className="text-navy-900">
                      {result.assignedDentistName || "Assigned"}
                    </strong>
                    {result.assignedDentistSpecialisation && (
                      <span className="block text-[11px] text-slate-500">
                        {result.assignedDentistSpecialisation}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Hash className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Token Number</span>
                    <strong className="text-teal-700 text-sm">
                      {result.tokenNumber ? `Token #${result.tokenNumber}` : "—"}
                    </strong>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>
              Privacy Protection: Age, gender, mobile, email, and clinical notes
              are never exposed on public tracking pages.
            </span>
            {(result.status === "Confirmed" ||
              result.status === "Rescheduled" ||
              result.status === "Completed") && (
              <Link
                href="/confirmation"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold hover:bg-teal-100"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download Confirmation Slip</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckAppointmentStatusPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pb-20">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto px-4 py-12 text-center text-xs text-slate-500">
              Loading appointment status tracker...
            </div>
          }
        >
          <StatusTrackingContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
